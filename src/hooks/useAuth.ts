import { useCallback, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import {
  registerUser,
  verifyEmail,
  loginUser,
  logoutUser,
  fetchUserData,
} from "@/features/auth/authSlice";
import { useRouter } from "next/navigation";
import { getCookie } from "@/lib/cookies";

export const useAuth = () => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { user, isAuthenticated, isLoading, error } = useAppSelector(
    (state) => state.auth
  );

  const register = useCallback(
    async (userData: {
      name: string;
      email: string;
      password: string;
      password_confirmation: string;
    }) => {
      try {
        await dispatch(registerUser(userData)).unwrap();
        router.push("/auth/verify-email");
        return true;
      } catch (error) {
        return false;
      }
    },
    [dispatch, router]
  );

  const verify = useCallback(
    async (data: { email: string; verification_code: string }) => {
      try {
        await dispatch(verifyEmail(data)).unwrap();
        router.push("/auth/login");
        return true;
      } catch (error) {
        return false;
      }
    },
    [dispatch, router]
  );

  const login = useCallback(
    async (credentials: { email: string; password: string }) => {
      try {
        await dispatch(loginUser(credentials)).unwrap();
        router.push("/account");
        return true;
      } catch (error) {
        return false;
      }
    },
    [dispatch, router]
  );

  const logout = useCallback(async () => {
    try {
      await dispatch(logoutUser()).unwrap();
      router.push("/auth/login");
      return true;
    } catch (error) {
      return false;
    }
  }, [dispatch, router]);

  // Check if user is authenticated on page load
  useEffect(() => {
    const token = getCookie("token");
    if (token && !isAuthenticated && !user) {
      dispatch(fetchUserData());
    }
  }, [dispatch, isAuthenticated, user]);

  return {
    user,
    isAuthenticated,
    isLoading,
    error,
    register,
    login,
    logout,
    verify,
  };
};
