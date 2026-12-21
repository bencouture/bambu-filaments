import { writeFileSync } from "node:fs";
import current from "../src/catalog.json" with { type: "json" };
import { update } from "./catalog.mjs";

const next = await update(current);
if (next) {
  writeFileSync("src/catalog.json", JSON.stringify(next.catalog, null, 4) + "\n");
  writeFileSync("src/source.json", JSON.stringify({ revision: next.revision }) + "\n");
  console.log("Updated from", next.revision);
} else {
  console.log("Catalog unchanged");
}
