// src/features/issues/issuesSlice.ts
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import * as issuesService from "./issuesService";
import { CreateIssueRequest, IssuesState } from "./types";

const initialState: IssuesState = {
  resources: null,
  userIssues: null,
  currentIssue: null,
  isLoadingResources: false,
  isLoadingIssues: false,
  isLoadingIssue: false,
  isSubmitting: false,
  error: null,
  successMessage: null,
};

// Fetch resources (categories, cities, districts)
export const fetchProblemResources = createAsyncThunk(
  "issues/fetchResources",
  async (_, { rejectWithValue }) => {
    try {
      return await issuesService.getProblemResources();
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
      return rejectWithValue({ message: "Failed to fetch resources" });
    }
  }
);

// Create new issue
export const createIssue = createAsyncThunk(
  "issues/createIssue",
  async (issueData: CreateIssueRequest, { rejectWithValue }) => {
    try {
      return await issuesService.createIssue(issueData);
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
      return rejectWithValue({ message: "Failed to create issue" });
    }
  }
);

// Fetch user issues
export const fetchUserIssues = createAsyncThunk(
  "issues/fetchUserIssues",
  async (_, { rejectWithValue }) => {
    try {
      return await issuesService.getUserIssues();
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
      return rejectWithValue({ message: "Failed to fetch user issues" });
    }
  }
);

// Delete issue
export const deleteIssue = createAsyncThunk(
  "issues/deleteIssue",
  async (issueId: string, { rejectWithValue }) => {
    try {
      return await issuesService.deleteIssue(issueId);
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
      return rejectWithValue({ message: "Failed to delete issue" });
    }
  }
);

// Get issue by ID
export const getIssueById = createAsyncThunk(
  "issues/getIssueById",
  async (issueId: string, { rejectWithValue }) => {
    try {
      return await issuesService.getIssueById(issueId);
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
      return rejectWithValue({ message: "Failed to get issue details" });
    }
  }
);

// Update issue
export const updateIssue = createAsyncThunk(
  "issues/updateIssue",
  async (
    issueData: { id: string; data: Partial<CreateIssueRequest> },
    { rejectWithValue }
  ) => {
    try {
      return await issuesService.updateIssue(issueData);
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
      return rejectWithValue({ message: "Failed to update issue" });
    }
  }
);

const issuesSlice = createSlice({
  name: "issues",
  initialState,
  reducers: {
    resetIssueState: (state) => {
      state.isSubmitting = false;
      state.error = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch resources
    builder.addCase(fetchProblemResources.pending, (state) => {
      state.isLoadingResources = true;
      state.error = null;
    });
    builder.addCase(fetchProblemResources.fulfilled, (state, action) => {
      state.isLoadingResources = false;
      state.resources = action.payload;
    });
    builder.addCase(fetchProblemResources.rejected, (state, action) => {
      state.isLoadingResources = false;
      state.error = action.payload as string;
    });

    // Create issue
    builder.addCase(createIssue.pending, (state) => {
      state.isSubmitting = true;
      state.error = null;
      state.successMessage = null;
    });
    builder.addCase(createIssue.fulfilled, (state, action) => {
      state.isSubmitting = false;
      state.successMessage = action.payload.message;
    });
    builder.addCase(createIssue.rejected, (state, action) => {
      state.isSubmitting = false;
      state.error = action.payload as string;
    });

    // Fetch user issues
    builder.addCase(fetchUserIssues.pending, (state) => {
      state.isLoadingIssues = true;
      state.error = null;
    });
    builder.addCase(fetchUserIssues.fulfilled, (state, action) => {
      state.isLoadingIssues = false;
      state.userIssues = action.payload;
    });
    builder.addCase(fetchUserIssues.rejected, (state, action) => {
      state.isLoadingIssues = false;
      state.error = action.payload as string;
    });

    // Delete issue
    builder.addCase(deleteIssue.pending, (state) => {
      state.isSubmitting = true;
      state.error = null;
    });
    builder.addCase(deleteIssue.fulfilled, (state, action) => {
      state.isSubmitting = false;
      state.successMessage = action.payload.message;
      // Remove the deleted issue from userIssues if it exists
      if (state.userIssues && state.userIssues.data) {
        state.userIssues.data = state.userIssues.data.filter(
          (issue) => issue.problem_id.toString() !== action.meta.arg
        );
      }
    });
    builder.addCase(deleteIssue.rejected, (state, action) => {
      state.isSubmitting = false;
      state.error = action.payload as string;
    });

    // Get issue by ID
    builder.addCase(getIssueById.pending, (state) => {
      state.isLoadingIssue = true;
      state.error = null;
    });
    builder.addCase(getIssueById.fulfilled, (state, action) => {
      state.isLoadingIssue = false;
      state.currentIssue = action.payload;
    });
    builder.addCase(getIssueById.rejected, (state, action) => {
      state.isLoadingIssue = false;
      state.error = action.payload as string;
    });

    // Update issue
    builder.addCase(updateIssue.pending, (state) => {
      state.isSubmitting = true;
      state.error = null;
      state.successMessage = null;
    });
    builder.addCase(updateIssue.fulfilled, (state, action) => {
      state.isSubmitting = false;
      state.successMessage = "Issue updated successfully";
      state.currentIssue = action.payload.problem;
    });
    builder.addCase(updateIssue.rejected, (state, action) => {
      state.isSubmitting = false;
      state.error = action.payload as string;
    });
  },
});

export const { resetIssueState } = issuesSlice.actions;
export default issuesSlice.reducer;
