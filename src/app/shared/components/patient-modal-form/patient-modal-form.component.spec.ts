import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PatientModalFormComponent } from './patient-modal-form.component';

describe('PatientModalFormComponent', () => {
  let component: PatientModalFormComponent;
  let fixture: ComponentFixture<PatientModalFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PatientModalFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PatientModalFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
