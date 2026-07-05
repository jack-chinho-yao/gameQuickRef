import type {ColumnDef, Lang, Row} from "../types.ts";

export type SortDirection = 'asc' | 'desc'

export interface SortState {
    key: string
    direction: SortDirection
}

function compareValues(a: Row, b: Row, column: ColumnDef, lang: Lang): number {
    switch (column.type) {
        case 'enum': {
            // Enum sort order is defined by the position of each value in column.options
            const order = (column.options ?? []).map(o => o.value)
            return order.indexOf(String(a[column.key])) - order.indexOf(String(b[column.key]))
        }
        case 'number':
            return Number(a[column.key]) - Number(b[column.key])
        case 'text':
            if(column.key === 'name') return a.name[lang].localeCompare(b.name[lang])
            return String(a[column.key]).localeCompare(String(b[column.key]))
        default:
            return 0; // image: not sortable
    }
}

export function sortRows(rows: Row[], column: ColumnDef, direction: SortDirection, lang: Lang): Row[] {
    if (column.sortable === false) return rows

    const factor = direction === 'desc' ? -1 : 1
    // Copy before sorting so we never mutate the caller's array
    return [...rows].sort((a, b) => compareValues(a, b, column, lang) * factor)
}