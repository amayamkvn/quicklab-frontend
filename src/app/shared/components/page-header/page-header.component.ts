import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-page-header',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './page-header.component.html',
    styleUrls: ['./page-header.component.scss']
})
export class PageHeaderComponent {
    @Input() title: string = '';
    @Input() subtitle: string = '';
    @Input() buttonLabel: string = '';
    @Input() buttonIcon: string = '';
    @Input() buttonClass: string = 'primary'; // primary, secondary

    @Output() actionClick = new EventEmitter<void>();

    onAction(): void {
        this.actionClick.emit();
    }
}
