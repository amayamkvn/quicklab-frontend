import { User } from './user.interface';

export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other',
}

export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  documentNumber: string;
  birthDate: Date | string;
  gender: Gender;
  phone?: string;
  email?: string;
  address?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  allergies?: string;
  medications?: string;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  fullName?: string; // Calculated
  age?: number; // Calculated
}

// ExamCategory is now a DB entity (exam_categories table), not an enum
export interface ExamCategoryModel {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface ExamType {
  id: string;
  code: string;
  name: string;
  description?: string;
  categoryId: string;       // UUID FK → exam_categories
  category?: ExamCategoryModel; // Joined relation
  price: number;
  sample?: string;
  normalValues?: string;
  unit?: string;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export enum OrderStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum PaymentStatus {
  UNPAID = 'unpaid',
  PARTIAL = 'partial',
  PAID = 'paid',
}

export interface Order {
  id: string;
  orderNumber: string;
  patientId: string;
  createdById: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  observations?: string;
  totalAmount: number;
  discountAmount: number;
  amountPaid: number;
  promotionId?: string;
  completedAt?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;

  patient?: Patient;
  createdBy?: User;
  orderExams?: OrderExam[];
}

export interface OrderExam {
  id: string;
  orderId: string;
  examTypeId: string;
  price: number;
  quantity: number;
  notes?: string;
  examType?: ExamType;
}

export enum ResultStatus {
  PENDING = 'pending',
  PENDING_SAMPLE = 'pending_sample',
  IN_PROCESS = 'in_process',
  RESAMPLE = 'resample',
  COMPLETED = 'completed',
  DELIVERED = 'delivered',
}

export interface Result {
  id: string;
  patientId: string;
  orderId: string;
  examTypeId: string;
  processedById?: string;
  status: ResultStatus;
  results?: any;
  observations?: string;
  pdfPath?: string;
  isDelivered: boolean;
  deliveredAt?: Date | string;
  processedAt?: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;

  patient?: Patient;
  order?: Order;
  examType?: ExamType;
  processedBy?: User;
}

export interface Promotion {
  id: string;
  name: string;
  description?: string;
  type: 'porcentaje' | 'fijo';
  discountPercentage?: number;
  discountAmount?: number;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}
