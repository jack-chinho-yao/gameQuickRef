export type Lang = 'en' | 'zh-TW'
export type LocalizedString = Record<Lang, string>

export type ColumnType = 'text' | 'enum' | 'number' | 'image'

export interface EnumOption {
    value: string
    color: string
    labelKey: string
}

export interface ColumnDef {
    key: string
    labelKey: string
    type: ColumnType
    sortable?: boolean
    filterable?: boolean
    options?: EnumOption[]
}

export type Row = { id: string; name: LocalizedString } & Record<string, unknown>

export interface DatasetConfig {
    id: string
    labelKey: string
    columns: ColumnDef[]
    rows: Row[]
}

export interface GameConfig {
    id: string
    name: LocalizedString
    datasets: DatasetConfig[]
}

