import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

const path = "resources/profiles/BBL/filament/filaments_color_codes.json";
const repo = "bambulab/BambuStudio";

export function validate(catalog) {
  assert(Array.isArray(catalog?.data) && catalog.data.length, "Expected nonempty data");
  assert.equal(catalog.total, catalog.data.length, "Incorrect total");
  const names = new Map();
  const variants = new Set();
  const spools = new Set();
  for (const row of catalog.data) {
    for (const key of ["fila_id", "fila_type", "fila_color_code", "fila_color_type", "color_code"]) {
      assert(typeof row?.[key] === "string" && row[key].trim(), "Invalid " + key);
    }
    const { fila_id: id, fila_type: name, fila_color_code: code, fila_color_name: labels } = row;
    assert(/^GF[A-Z][0-9]{2}$/.test(id) && /^[A-Z0-9]+$/.test(row.color_code), "Invalid spool ID");
    const spool = id + "-" + row.color_code;
    assert(!spools.has(spool), "Duplicate spool " + spool);
    spools.add(spool);
    assert(!names.has(id) || names.get(id) === name, "Conflicting family " + id);
    names.set(id, name);
    assert(!variants.has(code), "Duplicate variant " + code);
    variants.add(code);
    assert(typeof labels?.en === "string" && labels.en.trim() &&
      Object.values(labels).every(value => typeof value === "string"), "Invalid labels " + code);
    assert(Array.isArray(row.fila_color) && row.fila_color.length &&
      row.fila_color.every(value => typeof value === "string" && /^#[0-9a-f]{8}$/i.test(value)),
      "Invalid colors " + code);
  }
}

export async function update(current, request = fetch) {
  async function json(url, options) {
    const response = await request(url, options);
    if (!response.ok) throw new Error(url + " returned " + response.status);
    return response.json();
  }

  const commits = await json(`https://api.github.com/repos/${repo}/commits?sha=master&path=${path}&per_page=1`,
    { headers: process.env.GH_TOKEN ? { Authorization: "Bearer " + process.env.GH_TOKEN } : {} });
  const revision = commits[0]?.sha;
  assert(typeof revision === "string" && /^[a-f0-9]{40}$/.test(revision), "Invalid revision");
  const catalog = await json(`https://raw.githubusercontent.com/${repo}/${revision}/${path}`);
  validate(catalog);
  if (!isDeepStrictEqual(current, catalog)) return { catalog, revision };
}
