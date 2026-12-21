import { lookup, filamentName, variantId, type Filament } from "@bencouture/bambu-filaments";

const rows: readonly Filament[] = lookup("variantId", "A01-B6");
const name: string | undefined = filamentName(rows[0].fila_id);
const id: string = variantId(rows[0]);
const english: string = rows[0].fila_color_name.en;
// @ts-expect-error unknown field
lookup("typo", id);
// @ts-expect-error unknown families can be missing
const missing: string = filamentName("unknown");
