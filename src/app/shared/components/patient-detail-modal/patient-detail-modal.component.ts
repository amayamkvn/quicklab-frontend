import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DividerModule } from 'primeng/divider';
import { SkeletonModule } from 'primeng/skeleton';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';
import { PatientsService } from '../../../core/services/patients.service';
import { Patient } from '../../interfaces';

@Component({
  selector: 'app-patient-detail-modal',
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    TagModule,
    DividerModule,
    SkeletonModule,
  ],
  templateUrl: './patient-detail-modal.component.html',
  styleUrls: ['./patient-detail-modal.component.scss']
})
export class PatientDetailModalComponent implements OnInit {
  patient: Patient | null = null;
  loading = true;

  constructor(
    private patientsService: PatientsService,
    public ref: DynamicDialogRef,
    public config: DynamicDialogConfig
  ) {}

  ngOnInit(): void {
    const patientId: string = this.config.data?.patientId;
    if (patientId) {
      this.patientsService.findOne(patientId).subscribe({
        next: (res) => {
          if (res.success) this.patient = res.data;
          this.loading = false;
        },
        error: () => {
          this.loading = false;
          this.ref.close();
        }
      });
    } else {
      this.loading = false;
    }
  }

  getGenderLabel(gender: string): string {
    const map: Record<string, string> = {
      male: 'Masculino',
      female: 'Femenino',
      other: 'Otro'
    };
    return map[gender] ?? gender;
  }

  close(): void {
    this.ref.close();
  }
}
