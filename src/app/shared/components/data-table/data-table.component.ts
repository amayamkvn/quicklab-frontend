import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { TableColumn, TableAction } from '../../interfaces';

@Component({
    selector: 'app-data-table',
    standalone: true,
    imports: [
        CommonModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        TooltipModule,
        TagModule
    ],
    templateUrl: './data-table.component.html',
    styleUrls: ['./data-table.component.scss']
})
export class DataTableComponent {
    @Input() data: any[] = [];
    @Input() cols: TableColumn[] = [];
    @Input() loading: boolean = false;
    @Input() totalRecords: number = 0;
    @Input() rows: number = 10;
    @Input() paginator: boolean = true;
    @Input() lazy: boolean = true;
    @Input() actions: TableAction[] = [];
    @Input() globalFilterFields: string[] = [];
    @Input() searchPlaceholder: string = 'Búsqueda global...';
    @Input() stateKey: string = 'datatable-session';
    @Input() hideSearch: boolean = false;

    @Output() onLazyLoad = new EventEmitter<any>();
    @Output() onAction = new EventEmitter<{ action: string, data: any }>();
    @Output() onGlobalFilter = new EventEmitter<string>();

    onFilter(event: any): void {
        this.onGlobalFilter.emit(event.target.value);
    }

    handleAction(action: string, row: any): void {
        this.onAction.emit({ action, data: row });
    }

    getAlignClass(align?: string): string {
        switch (align) {
            case 'center': return 'text-center';
            case 'right': return 'text-right';
            default: return 'text-left';
        }
    }

    resolveFieldData(data: any, field: string): any {
        if (data && field) {
            if (field.indexOf('.') === -1) {
                return data[field];
            } else {
                let fields: string[] = field.split('.');
                let value = data;
                for (let i = 0, len = fields.length; i < len; ++i) {
                    if (value == null) {
                        return null;
                    }
                    value = value[fields[i]];
                }
                return value;
            }
        } else {
            return null;
        }
    }
}
