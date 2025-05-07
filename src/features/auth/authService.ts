// src/features/auth/authService.ts
import api from "@/lib/api";
import { setCookie, deleteCookie } from "@/lib/cookies";
import {
  LoginRequest,
  RegisterRequest,
  VerifyEmailRequest,
  LoginResponse,
  RegisterResponse,
  VerifyEmailResponse,
  LogoutResponse,
  UserResponse,
  UpdateUserRequest,
  ChangePasswordRequest,
  ChangePasswordResponse,
} from "./types";

// Register a new user
export const register = async (
  userData: RegisterRequest
): Promise<RegisterResponse> => {
  const response = await api.post("/register", userData);
  // Store email in session storage for verification
  sessionStorage.setItem("email", userData.email);
  return response.data;
};

// Verify email with code
export const verifyEmail = async (
  verifyData: VerifyEmailRequest
): Promise<VerifyEmailResponse> => {
  const response = await api.post("/verify-email", verifyData);
  return response.data;
};

// Login user
export const login = async (
  credentials: LoginRequest
): Promise<LoginResponse> => {
  const response = await api.post("/login", credentials);
  // Set token in cookie
  if (response.data.token) {
    setCookie("token", response.data.token, 7); // Store for 7 days
  }
  return response.data;
};

// Logout user
export const logout = async (): Promise<LogoutResponse> => {
  const response = await api.post("/logout");
  // Remove the token from cookies
  deleteCookie("token");
  return response.data;
};

// Get user profile
export const getUserProfile = async (): Promise<UserResponse> => {
  const response = await api.get("/user");
  return response.data;
};

// Update user profile
export const updateUserProfile = async (
  userData: UpdateUserRequest
): Promise<UserResponse> => {
  // If there's a photo, we need to use FormData
  if (userData.photo) {
    const formData = new FormData();
    if (userData.name) formData.append("name", userData.name);
    if (userData.surname) formData.append("surname", userData.surname);
    if (userData.email) formData.append("email", userData.email);
    formData.append("photo", userData.photo);

    const response = await api.post("/user", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  } else {
    // Without photo, we can send JSON
    const response = await api.post("/user", userData);
    return response.data;
  }
};

// Change user password
export const changeUserPassword = async (
  passwordData: ChangePasswordRequest
): Promise<ChangePasswordResponse> => {
  const response = await api.post("/user/change-password", passwordData);
  return response.data;
};

// Delete user profile photo
export const deleteUserPhoto = async (): Promise<UserResponse> => {
  const response = await api.delete("/user/photo");
  return response.data;
};
