// src/features/issues/issuesSlice.ts
import {
  createSlice,
  createAsyncThunk,
  createSelector,
} from "@reduxjs/toolkit";
import * as issuesService from "./issuesService";
import { CreateIssueRequest, IssuesState, UserIssue } from "./types";
import { RootState } from "@/lib/store";

const initialState: IssuesState = {
  resources: null,
  userIssues: null,
  currentIssue: null,
  issuesById: {},
  isLoadingResources: false,
  isLoadingIssues: false,
  isLoadingIssue: false,
  isSubmitting: false,
  error: null,
  successMessage: null,
  lastFetchedAt: null,
};

export const fetchProblemResources = createAsyncThunk(
  "issues/fetchResources",
  async (_, { rejectWithValue, getState }) => {
    const state = getState() as RootState;
    if (state.issues.resources) {
      return state.issues.resources;
    }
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

export const fetchUserIssues = createAsyncThunk(
  "issues/fetchUserIssues",
  async (_, { rejectWithValue, getState }) => {
    const state = getState() as RootState;

    const currentTime = Date.now();
    const lastFetchTime = state.issues.lastFetchedAt || 0;
    const fiveMinutesInMs = 5 * 60 * 1000;

    if (
      state.issues.userIssues &&
      currentTime - lastFetchTime < fiveMinutesInMs
    ) {
      return state.issues.userIssues;
    }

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

export const getIssueById = createAsyncThunk(
  "issues/getIssueById",
  async (issueId: string, { rejectWithValue, getState }) => {
    const state = getState() as RootState;

    if (state.issues.issuesById && state.issues.issuesById[issueId]) {
      return { fromCache: true, data: state.issues.issuesById[issueId] };
    }

    if (state.issues.userIssues && state.issues.userIssues.data) {
      const issueFromList = state.issues.userIssues.data.find(
        (issue: UserIssue) => issue.problem_id.toString() === issueId
      );

      if (issueFromList) {
        return { fromCache: true, data: { problem: issueFromList } };
      }
    }

    try {
      const data = await issuesService.getIssueById(issueId);
      return { fromCache: false, data };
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

export const selectIssueById = createSelector(
  [(state: RootState) => state.issues.issuesById, (_, issueId) => issueId],
  (issuesById, issueId) => issuesById[issueId] || null
);

export const selectUserIssues = (state: RootState) => state.issues.userIssues;

const issuesSlice = createSlice({
  name: "issues",
  initialState,
  reducers: {
    resetIssueState: (state) => {
      state.isSubmitting = false;
      state.error = null;
      state.successMessage = null;
    },
    clearCurrentIssue: (state) => {
      state.currentIssue = null;
    },
    resetIssues: () => initialState,
  },
  extraReducers: (builder) => {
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

    builder.addCase(fetchUserIssues.pending, (state) => {
      state.isLoadingIssues = true;
      state.error = null;
    });
    builder.addCase(fetchUserIssues.fulfilled, (state, action) => {
      state.isLoadingIssues = false;
      state.userIssues = action.payload;
      state.lastFetchedAt = Date.now();

      if (action.payload && action.payload.data) {
        action.payload.data.forEach((issue: UserIssue) => {
          state.issuesById[issue.problem_id.toString()] = { problem: issue };
        });
      }
    });
    builder.addCase(fetchUserIssues.rejected, (state, action) => {
      state.isLoadingIssues = false;
      state.error = action.payload as string;
    });

    builder.addCase(deleteIssue.pending, (state) => {
      state.isSubmitting = true;
      state.error = null;
    });
    builder.addCase(deleteIssue.fulfilled, (state, action) => {
      state.isSubmitting = false;
      state.successMessage = action.payload.message;

      if (state.userIssues && state.userIssues.data) {
        state.userIssues.data = state.userIssues.data.filter(
          (issue: UserIssue) => issue.problem_id.toString() !== action.meta.arg
        );
      }

      if (state.issuesById && state.issuesById[action.meta.arg]) {
        delete state.issuesById[action.meta.arg];
      }
    });
    builder.addCase(deleteIssue.rejected, (state, action) => {
      state.isSubmitting = false;
      state.error = action.payload as string;
    });

    builder.addCase(getIssueById.pending, (state) => {
      state.isLoadingIssue = true;
      state.error = null;
    });
    builder.addCase(getIssueById.fulfilled, (state, action) => {
      state.isLoadingIssue = false;

      if (!action.payload.fromCache || !state.currentIssue) {
        state.currentIssue = action.payload.data;
      }

      const issueData = action.payload.data;
      const problemId =
        "problem" in issueData
          ? issueData.problem.problem_id.toString()
          : issueData.problem_id.toString();

      state.issuesById[problemId] = issueData;
    });
    builder.addCase(getIssueById.rejected, (state, action) => {
      state.isLoadingIssue = false;
      state.error = action.payload as string;
    });

    builder.addCase(updateIssue.pending, (state) => {
      state.isSubmitting = true;
      state.error = null;
      state.successMessage = null;
    });
    builder.addCase(updateIssue.fulfilled, (state, action) => {
      state.isSubmitting = false;
      state.successMessage = "Issue updated successfully";

      if (action.payload.problem) {
        state.currentIssue = { problem: action.payload.problem };

        const issueId = action.payload.problem.problem_id.toString();
        state.issuesById[issueId] = { problem: action.payload.problem };

        if (state.userIssues && state.userIssues.data) {
          state.userIssues.data = state.userIssues.data.map(
            (issue: UserIssue) =>
              issue.problem_id.toString() === action.meta.arg.id
                ? action.payload.problem
                : issue
          );
        }
      }
    });
    builder.addCase(updateIssue.rejected, (state, action) => {
      state.isSubmitting = false;
      state.error = action.payload as string;
    });

    // Add a case to handle app/clearState action
    builder.addCase("app/clearState", () => initialState);
  },
});

export const { resetIssueState, clearCurrentIssue, resetIssues } =
  issuesSlice.actions;
export default issuesSlice.reducer;
