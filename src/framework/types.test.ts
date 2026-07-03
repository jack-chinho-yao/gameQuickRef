import {describe, it, expectTypeOf} from 'vitest'
import type {GameConfig, ColumnDef, Row, Lang} from './types'

describe('framework types', () => {
    it('models a valid game config', () => {
        const col: ColumnDef = {key: 'fire', labelKey: 'col.fire', type: 'enum', sortable: true}
        const row: Row = {id: 'x', name: {en: 'X', 'zh-TW': 'X'}, fire: 'weak'}
        const cfg: GameConfig = {
            id: 'g',
            name: {en: 'G', 'zh-TW': 'G'},
            datasets: [{id: 'd', labelKey: 'd', columns: [col], rows: [row]}],
        }
        expectTypeOf(cfg.id).toEqualTypeOf<string>()
        expectTypeOf<Lang>().toEqualTypeOf<'en' | 'zh-TW'>()
    })
})
