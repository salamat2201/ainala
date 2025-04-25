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
