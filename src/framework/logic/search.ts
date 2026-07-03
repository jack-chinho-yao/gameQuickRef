import type {Row} from "../types.ts";

export function searchRows(rows: Row[], query: string): Row[] {
    const q = query.trim().toLowerCase();
    if (q === '') return rows
    return rows.filter((row) => {
        const en = row.name.en.toLowerCase();
        const zh = row.name["zh-TW"].toLowerCase();
        return en.includes(q) || zh.includes(q);
    })
}
