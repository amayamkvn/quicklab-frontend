import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { PatientsService } from '../../../core/services/patients.service';
import { Patient } from '../../../shared/interfaces';

@Component({
    selector: 'app-patient-detail',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        ButtonModule,
        CardModule,
        TagModule
    ],
    templateUrl: './patient-detail.component.html'
})
export class PatientDetailComponent implements OnInit {
    patient: Patient | null = null;
    loading: boolean = true;

    constructor(
        private patientsService: PatientsService,
        private route: ActivatedRoute,
        private router: Router
    ) { }

    ngOnInit(): void {
        const id = this.route.snapshot.paramMap.get('id');
        if (id) {
            this.loadPatient(id);
        } else {
            this.router.navigate(['/app/patients']);
        }
    }

    loadPatient(id: string): void {
        this.loading = true;
        this.patientsService.findOne(id).subscribe({
            next: (response) => {
                if (response.success) {
                    this.patient = response.data;
                }
                this.loading = false;
            },
            error: (error) => {
                console.error('Error loading patient', error);
                this.loading = false;
                this.router.navigate(['/app/patients']);
            }
        });
    }

    goBack(): void {
        this.router.navigate(['/app/patients']);
    }

    editPatient(): void {
        if (this.patient) {
            this.router.navigate([`/app/patients/${this.patient.id}/edit`]);
        }
    }
}
