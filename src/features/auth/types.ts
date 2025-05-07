// src/features/auth/types.ts
import { User } from "@/types";

// Request types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface VerifyEmailRequest {
  email: string;
  verification_code: number;
}

export interface UpdateUserRequest {
  name?: string;
  surname?: string;
  email?: string;
  photo?: File | null;
}

export interface ChangePasswordRequest {
  old_password: string;
  new_password: string;
  new_password_confirmation: string;
}

// Response types
export interface LoginResponse {
  message: string;
  token: string;
  user?: User;
}

export interface RegisterResponse {
  message: string;
}

export interface VerifyEmailResponse {
  message: string;
  user: User;
}

export interface LogoutResponse {
  message: string;
}

export interface UserResponse {
  user_id?: string;
  name: string;
  surname: string | null;
  email: string;
  photo_url: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ChangePasswordResponse {
  message: string;
}

// State type
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}
