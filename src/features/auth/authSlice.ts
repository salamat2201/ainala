// src/features/auth/authSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { AuthState, UpdateUserRequest, ChangePasswordRequest } from "./types";
import * as authService from "./authService";
import { User, UserRole } from "@/types";

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

// Register user
export const registerUser = createAsyncThunk(
  "auth/register",
  async (
    userData: {
      name: string;
      email: string;
      password: string;
      password_confirmation: string;
    },
    { rejectWithValue }
  ) => {
    try {
      return await authService.register(userData);
    } catch (error: unknown) {
      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response
      ) {
        return rejectWithValue(error.response.data);
      }
      return rejectWithValue({ message: "Registration failed" });
    }
  }
);

// Verify email
export const verifyEmail = createAsyncThunk(
  "auth/verifyEmail",
  async (
    data: { email: string; verification_code: number },
    { rejectWithValue }
  ) => {
    try {
      return await authService.verifyEmail(data);
    } catch (error: unknown) {
      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response
      ) {
        return rejectWithValue(error.response.data);
      }
      return rejectWithValue({ message: "Verification failed" });
    }
  }
);

// Login user
export const loginUser = createAsyncThunk(
  "auth/login",
  async (
    credentials: { email: string; password: string },
    { rejectWithValue, dispatch }
  ) => {
    try {
      const response = await authService.login(credentials);
      // Automatically fetch user data after successful login
      if (response.token) {
        dispatch(fetchUserData());
      }
      return response;
    } catch (error: unknown) {
      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response
      ) {
        return rejectWithValue(error.response.data);
      }
      return rejectWithValue({ message: "Login failed" });
    }
  }
);

// Logout user
export const logoutUser = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      return await authService.logout();
    } catch (error: unknown) {
      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response
      ) {
        return rejectWithValue(error.response.data);
      }
      return rejectWithValue({ message: "Logout failed" });
    }
  }
);

// Fetch user data
export const fetchUserData = createAsyncThunk(
  "auth/fetchUser",
  async (_, { rejectWithValue }) => {
    try {
      return await authService.getUserProfile();
    } catch (error: unknown) {
      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response
      ) {
        return rejectWithValue(error.response.data);
      }
      return rejectWithValue({ message: "Failed to fetch user data" });
    }
  }
);

// Update user profile
export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async (userData: UpdateUserRequest, { rejectWithValue }) => {
    try {
      return await authService.updateUserProfile(userData);
    } catch (error: unknown) {
      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response
      ) {
        return rejectWithValue(error.response.data);
      }
      return rejectWithValue({ message: "Failed to update profile" });
    }
  }
);

// Change password
export const changePassword = createAsyncThunk(
  "auth/changePassword",
  async (passwordData: ChangePasswordRequest, { rejectWithValue }) => {
    try {
      return await authService.changeUserPassword(passwordData);
    } catch (error: unknown) {
      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response
      ) {
        return rejectWithValue(error.response.data);
      }
      return rejectWithValue({ message: "Failed to change password" });
    }
  }
);

// Delete user photo
export const deletePhoto = createAsyncThunk(
  "auth/deletePhoto",
  async (_, { rejectWithValue }) => {
    try {
      return await authService.deleteUserPhoto();
    } catch (error: unknown) {
      if (
        error &&
        typeof error === "object" &&
        "response" in error &&
        error.response &&
        typeof error.response === "object" &&
        "data" in error.response
      ) {
        return rejectWithValue(error.response.data);
      }
      return rejectWithValue({ message: "Failed to delete photo" });
    }
  }
);

export const updateUser = (user: User) => ({
  type: "auth/updateUser",
  payload: user,
});

// Action to clear all app state
export const clearAppState = () => ({
  type: "app/clearState",
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    resetAuth: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.error = null;
    },
    updateUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Register user
    builder.addCase(registerUser.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(registerUser.fulfilled, (state) => {
      state.isLoading = false;
    });
    builder.addCase(registerUser.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // Verify email
    builder.addCase(verifyEmail.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(verifyEmail.fulfilled, (state) => {
      state.isLoading = false;
    });
    builder.addCase(verifyEmail.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // Login user
    builder.addCase(loginUser.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(loginUser.fulfilled, (state, action) => {
      state.isLoading = false;
      state.isAuthenticated = true;
      state.token = action.payload.token;

      // If the response contains user data, update it immediately
      if (action.payload.user) {
        state.user = {
          user_id: action.payload.user.user_id || "",
          name: action.payload.user.name,
          surname: action.payload.user.surname,
          email: action.payload.user.email,
          role: action.payload.user.role as UserRole,
          photo_url: action.payload.user.photo_url,
        };
      }
      // Note: If no user data, fetchUserData is already dispatched in the loginUser thunk
    });
    builder.addCase(loginUser.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // Logout user
    builder.addCase(logoutUser.pending, (state) => {
      state.isLoading = true;
    });
    builder.addCase(logoutUser.fulfilled, (state) => {
      state.isLoading = false;
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
    });
    builder.addCase(logoutUser.rejected, (state) => {
      state.isLoading = false;
    });

    // Fetch user data
    builder.addCase(fetchUserData.pending, (state) => {
      state.isLoading = true;
    });
    builder.addCase(fetchUserData.fulfilled, (state, action) => {
      state.isLoading = false;
      state.isAuthenticated = true;
      state.user = {
        user_id: action.payload.user_id || "",
        name: action.payload.name,
        surname: action.payload.surname,
        email: action.payload.email,
        role: action.payload.status as UserRole,
        photo_url: action.payload.photo_url,
      };
    });
    builder.addCase(fetchUserData.rejected, (state) => {
      state.isLoading = false;
      state.isAuthenticated = false;
      state.user = null;
      state.token = null;
    });

    // Update user profile
    builder.addCase(updateProfile.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(updateProfile.fulfilled, (state, action) => {
      state.isLoading = false;
      if (state.user) {
        state.user = {
          ...state.user,
          name: action.payload.name,
          surname: action.payload.surname,
          email: action.payload.email,
          photo_url: action.payload.photo_url,
        };
      }
    });
    builder.addCase(updateProfile.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // Change password
    builder.addCase(changePassword.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(changePassword.fulfilled, (state) => {
      state.isLoading = false;
    });
    builder.addCase(changePassword.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });

    // Delete user photo
    builder.addCase(deletePhoto.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(deletePhoto.fulfilled, (state) => {
      state.isLoading = false;
      if (state.user) {
        state.user = {
          ...state.user,
          photo_url: null,
        };
      }
    });
    builder.addCase(deletePhoto.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload as string;
    });
  },
});

export const { resetAuth } = authSlice.actions;
export default authSlice.reducer;
