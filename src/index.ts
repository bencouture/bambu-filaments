import snapshot from "./catalog.json";
import source from "./source.json";

export const catalog = snapshot;
export const revision = source.revision;
export type Filament = typeof catalog.data[number];

export function variantId(row: Filament): string {
  return row.fila_id.slice(2) + "-" + row.color_code;
}

export type LookupField = "variantId" | "fila_id" | "fila_type" | "fila_color_code"
  | "color_code" | "fila_color_type" | "fila_color_name" | "fila_color";

function key(field: LookupField, value: string): string {
  const text = value.trim().toLowerCase();
  return field + ":" + (field === "fila_color" ? text.replace(/^#/, "") : text);
}

const index = new Map<string, Filament[]>();
for (const row of catalog.data) {
  const fields: Record<LookupField, string[]> = {
    variantId: [variantId(row)],
    fila_id: [row.fila_id],
    fila_type: [row.fila_type],
    fila_color_code: [row.fila_color_code],
    color_code: [row.color_code],
    fila_color_type: [row.fila_color_type],
    fila_color_name: Object.values(row.fila_color_name),
    fila_color: row.fila_color.flatMap(hex => [hex, hex.slice(0, 7)])
  };
  for (const field of Object.keys(fields) as LookupField[]) {
    for (const value of fields[field]) {
      if (!value.trim()) continue;
      const id = key(field, value);
      const matches = index.get(id);
      if (!matches) index.set(id, [row]);
      else if (matches[matches.length - 1] !== row) matches.push(row);
    }
  }
}

export function lookup(field: LookupField, value: string): readonly Filament[] {
  return index.get(key(field, value)) ?? [];
}

export function filamentName(id: string): string | undefined {
  return lookup("fila_id", id)[0]?.fila_type;
}
