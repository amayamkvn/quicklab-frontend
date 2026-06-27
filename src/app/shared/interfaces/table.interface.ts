export interface TableColumn {
    field: string;
    header: string;
    type?: 'text' | 'date' | 'boolean' | 'currency' | 'actions' | 'custom' | 'tag' | 'number' | 'percentage';
    sortable?: boolean;
    width?: string;
    align?: 'left' | 'center' | 'right';
    tagConfig?: {
        getSeverity?: (value: any) => string;
        getLabel?: (value: any) => string;
    };
}

export interface TableAction {
    label?: string;
    icon?: string;
    class?: string;
    tooltip?: string;
    action: string; // identifier for the event
    show?: (row: any) => boolean;
}
