import type {Row} from '../types.ts'
import {searchRows} from './search'

const rows: Row[] = [
    {id: 'a', name: {en: 'Tricephalos', 'zh-TW': '三相一神'}},
    {id: 'b', name: {en: 'Gladius', 'zh-TW': '裂罅之獸'}},
]

describe('searchRows', () => {
    it('returns all rows for empty query', () => {
        expect(searchRows(rows, '   ')).toHaveLength(2)
    })
    it('matches English name case-insensitively', () => {
        expect(searchRows(rows, 'tri').map((r) => r.id)).toEqual(['a'])
    })
    it('matches Chinese name regardless of active language', () => {
        expect(searchRows(rows, '裂罅').map((r) => r.id)).toEqual(['b'])
    })
    it('returns empty array when nothing matches', () => {
        expect(searchRows(rows, 'zzz')).toEqual([])
    })
})
