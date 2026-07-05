import type {ColumnDef, Row} from "../types.ts";
import {sortRows} from "./sort.ts";


const fire: ColumnDef = {
    key: 'fire',
    labelKey: 'col.fire',
    type: 'enum',
    options: [
        {value: 'weak', color: 'red', labelKey: 'v.weak'},
        {value: 'normal', color: 'default', labelKey: 'v.normal'},
        {value: 'immune', color: 'purple', labelKey: 'v.immune'},
    ],
}

const nameCol: ColumnDef = {key: 'name', labelKey: 'col.name', type: 'text'}
const rows: Row[] = [
    {id: 'a', name: {en: 'Beta', 'zh-TW': 'B'}, fire: 'normal'},
    {id: 'b', name: {en: 'Alpha', 'zh-TW': 'A'}, fire: 'weak'},
    {id: 'c', name: {en: 'Gamma', 'zh-TW': 'C'}, fire: 'immune'},
]


describe('sortRows', () => {
    it('sorts enum by canonical option order ascending', () => {
        expect(sortRows(rows, fire, 'asc', 'en').map((r) => r.id)).toEqual(['b', 'a', 'c'])
    })
    it('sorts enum descending', () => {
        expect(sortRows(rows, fire, 'desc', 'en').map((r) => r.id)).toEqual(['c', 'a', 'b'])
    })
    it('sorts name column by active language', () => {
        expect(sortRows(rows, nameCol, 'asc', 'en').map((r) => r.id)).toEqual(['b', 'a', 'c'])
    })
    it('does not mutate the input array', () => {
        const copy = [...rows]
        sortRows(rows, fire, 'asc', 'en')
        expect(rows).toEqual(copy)
    })
})




