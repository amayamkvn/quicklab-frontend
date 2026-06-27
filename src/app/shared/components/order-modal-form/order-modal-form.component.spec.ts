import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OrderModalFormComponent } from './order-modal-form.component';

describe('OrderModalFormComponent', () => {
  let component: OrderModalFormComponent;
  let fixture: ComponentFixture<OrderModalFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrderModalFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OrderModalFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
