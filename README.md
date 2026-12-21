# @bencouture/bambu-filaments

An unofficial, offline snapshot of Bambu Studio's filament color catalog.
Zero runtime dependencies. Works with TypeScript, ESM, CommonJS and Next.js.
Install a specific release to pin a Docker build. Upgrade and rebuild to refresh it.

```sh
npm install --save-exact @bencouture/bambu-filaments
```

```ts
import { catalog, filamentName, lookup, revision, variantId } from "@bencouture/bambu-filaments";

filamentName("GFA19");                   // "PLA Pure"
const [spool] = lookup("variantId", "A01-B6");
if (spool) console.log(variantId(spool), spool.fila_color_code); // A01-B6 11602
console.log(catalog.total, revision);
```

Use the same package in an Express app.

```js
const { lookup } = require("@bencouture/bambu-filaments");
app.get("/filaments/:id", (req, res) => {
  res.json(lookup("fila_id", req.params.id));
});
```

## Lookup keys

| Field | Example | Meaning |
| --- | --- | --- |
| variantId | A01-B6 | Derived spool ID (MQTT tray_id_name) |
| fila_id | GFA01 | Family |
| fila_type | PLA Matte | Product name |
| fila_color_code | 11602 | SKU as a string |
| color_code | B6 | Color suffix shared by families |
| fila_color_name | Dark Blue | Any nonblank translation |
| fila_color | 042F56FF | Any swatch, RGB or RGBA, optional # |
| fila_color_type | 单色 | Upstream color category |

Matches are exact after trimming and lowercasing. RGB ignores alpha.
Results contain each matching row once in upstream order. Treat the shared
rows and arrays as read-only. Unknown keys return an empty array and unknown
families return undefined from filamentName. Generic profiles outside the
color file are excluded. Spool IDs use the family without GF plus a hyphen
and color suffix. These are derived from Studio, not verified against every physical tag.

Access all fields via catalog.data or import the raw
`@bencouture/bambu-filaments/catalog.json` subpath. Filament and LookupField
are exported types.

## Maintenance

Use Node 24. Run `npm ci`, `npm test`, and optionally `npm run sync` followed
by tests to refresh locally. CI tests pushes and pull requests. Catalog runs
daily at 04:27 UTC and manually on main. It fetches the latest commit touching
the file on master, downloads that immutable revision and validates it.
Object key order and whitespace are ignored. Array order and every value
are observable. A change triggers tests and an atomic main commit and patch
tag. The source revision stays pinned on no-op runs. Reserve minor and major
versions for deliberate library changes.

Configure npm trusted publishing for bencouture/bambu-filaments with
`publish.yml` and no environment. For the first release or a retry, run
Catalog on main with an existing tag such as v1.0.0. This publishes publicly.
Package changes merged to main publish a patch release. Set the GitHub Actions
repository variable NPM_PUBLISH to true to also publish catalog syncs. Leave the
tag input blank for a regular sync.

## Source and license

[Original Bambu Studio catalog](https://github.com/bambulab/BambuStudio/blob/master/resources/profiles/BBL/filament/filaments_color_codes.json)
by Bambu Lab and contributors. See src/source.json for the exact Git revision.
The snapshot preserves all upstream data. This package adds indexing and
TypeScript declarations. The package code is licensed under MIT (see
LICENSE-MIT). The bundled upstream catalog comes from Bambu Studio, which is
licensed under AGPL-3.0 (see LICENSE); its separate licensing implications
have not been resolved. Package metadata conservatively reflects both licenses.
