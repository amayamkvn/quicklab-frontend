// Re-export all interfaces from a single entry point
export * from './user.interface';
export * from './navigation.interface';
export * from './models';
export * from './table.interface';

// Common API response interface
export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

// HTTP Error response interface
export interface HttpErrorResponse {
  error: {
    message: string;
    statusCode: number;
    error: string;
  };
}