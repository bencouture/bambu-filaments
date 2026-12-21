import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { catalog, revision, filamentName, lookup, variantId } from "@bencouture/bambu-filaments";
import source from "../src/catalog.json" with { type: "json" };
import { validate, update } from "../scripts/catalog.mjs";

test("ESM, CommonJS and raw JSON expose the complete validated snapshot", () => {
  const require = createRequire(import.meta.url);
  validate(source);
  assert.deepEqual(catalog, source);
  assert.equal(require("@bencouture/bambu-filaments").catalog, catalog);
  assert.equal(require("@bencouture/bambu-filaments/catalog.json"), catalog);
  assert.match(revision, /^[0-9a-f]{40}$/);
});

test("known RFID and family IDs, whitespace, case and unknowns", () => {
  assert.equal(filamentName(" gfa19 "), "PLA Pure");
  assert.equal(lookup("variantId", "a01-b6")[0].fila_color_code, "11602");
  assert.equal(filamentName("unknown"), undefined);
  assert.deepEqual(lookup("fila_color_name", " "), []);
  assert.deepEqual(lookup("variantId", "unknown"), []);
});

test("every variant, translation, color and shared field is indexed once per row", () => {
  for (const row of catalog.data) {
    assert.deepEqual(lookup("variantId", variantId(row)), [row]);
    assert.deepEqual(lookup("fila_color_code", row.fila_color_code), [row]);
    assert.equal(filamentName(row.fila_id), row.fila_type);
    for (const field of ["fila_id", "fila_type", "color_code", "fila_color_type"]) {
      assert.deepEqual(lookup(field, row[field]), catalog.data.filter(x => x[field] === row[field]));
    }
    for (const text of Object.values(row.fila_color_name).filter(Boolean)) {
      const hits = lookup("fila_color_name", text);
      assert.equal(hits.filter(x => x === row).length, 1);
    }
    for (const hex of row.fila_color) {
      for (const value of [hex, hex.slice(1), hex.slice(1, 7)]) {
        assert(lookup("fila_color", value).includes(row));
      }
    }
  }
});

const row = source.data[0];
const sample = { total: 1, data: [row] };
test("reject malformed, empty, inconsistent and ambiguous snapshots", () => {
  for (const invalid of [null, {}, { total: 0, data: [] }, { ...sample, total: 2 }]) {
    assert.throws(() => validate(invalid));
  }
  for (const field of Object.keys(row)) {
    assert.throws(() => validate({ total: 1, data: [{ ...row, [field]: null }] }));
  }
  for (const changes of [{ fila_color: ["#abcd"] }, { fila_color: [] }, { fila_color_name: { en: "x", de: 3 } },
    { fila_id: "foo" }, { color_code: "!" }]) {
    assert.throws(() => validate({ total: 1, data: [{ ...row, ...changes }] }));
  }
  for (const changes of [{ color_code: "X9" }, { fila_color_code: "99999" },
    { color_code: "X9", fila_color_code: "99999", fila_type: "Conflict" }]) {
    assert.throws(() => validate({ total: 2, data: [row, { ...row, ...changes }] }));
  }
});

const sha = "a".repeat(40);
function upstream(data, commits = [{ sha }]) {
  return async url => {
    if (url.startsWith("https://api.github.com/")) return Response.json(commits);
    assert(url.includes("/" + sha + "/"));
    return Response.json(data);
  };
}

test("sync ignores object key order and revision-only changes, preserves new fields", async () => {
  assert.equal(await update(sample, upstream({ data: [row], total: 1 })), undefined);
  const changed = { ...sample, extra: true };
  assert.deepEqual(await update(sample, upstream(changed)), { catalog: changed, revision: sha });
});

test("sync fails closed on HTTP errors, invalid revisions, JSON and data", async () => {
  await assert.rejects(update(sample, async () => new Response("", { status: 503 })), /503/);
  await assert.rejects(update(sample, upstream(sample, [{ sha: "master" }])), /revision/);
  await assert.rejects(update(sample, async () => new Response("bad")), SyntaxError);
  await assert.rejects(update(sample, upstream({})), /nonempty/);
});
