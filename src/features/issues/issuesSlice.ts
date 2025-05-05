import {
  createSlice,
  createAsyncThunk,
  createSelector,
} from "@reduxjs/toolkit";
import * as issuesService from "./issuesService";
import {
  CreateIssueRequest,
  IssuesState,
  IssueFilters,
  IssueStatus,
  Comment,
} from "./types";
import { RootState } from "@/lib/store";

const initialState: IssuesState = {
  resources: null,
  userIssues: null,
  currentIssue: null,
  issuesById: {},
  issuesList: null,
  isLoadingResources: false,
  isLoadingIssues: false,
  isLoadingIssue: false,
  isLoadingIssuesList: false,
  isSubmitting: false,
  error: null,
  successMessage: null,
  lastFetchedAt: null,
  comments: [],
  isLoadingComments: false,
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
        (issue) => issue.problem_id.toString() === issueId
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

export const fetchPublicIssueById = createAsyncThunk(
  "issues/fetchPublicIssueById",
  async (issueId: string, { rejectWithValue, getState }) => {
    const state = getState() as RootState;

    if (state.issues.issuesById && state.issues.issuesById[issueId]) {
      return { fromCache: true, data: state.issues.issuesById[issueId] };
    }

    try {
      const response = await issuesService.getPublicIssueById(issueId);
      return { fromCache: false, data: response };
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

export const fetchIssues = createAsyncThunk(
  "issues/fetchIssues",
  async (filters: Partial<IssueFilters>, { rejectWithValue }) => {
    try {
      return await issuesService.fetchIssuesList(filters);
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
      return rejectWithValue({ message: "Failed to fetch issues" });
    }
  }
);

export const likeIssue = createAsyncThunk(
  "issues/likeIssue",
  async (issueId: string, { rejectWithValue }) => {
    try {
      return await issuesService.likeIssue(issueId);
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
      return rejectWithValue({ message: "Failed to like issue" });
    }
  }
);

export const fetchIssueComments = createAsyncThunk(
  "issues/fetchIssueComments",
  async (issueId: string, { rejectWithValue }) => {
    try {
      return await issuesService.getIssueComments(issueId);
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
      return rejectWithValue({ message: "Failed to fetch comments" });
    }
  }
);

export const addIssueComment = createAsyncThunk(
  "issues/addIssueComment",
  async (
    { issueId, content }: { issueId: string; content: string },
    { rejectWithValue }
  ) => {
    try {
      return await issuesService.addIssueComment(issueId, content);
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
      return rejectWithValue({ message: "Failed to add comment" });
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
        action.payload.data.forEach((issue) => {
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
          (issue) => issue.problem_id.toString() !== action.meta.arg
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

    builder.addCase(fetchPublicIssueById.pending, (state) => {
      state.isLoadingIssue = true;
      state.error = null;
    });
    builder.addCase(fetchPublicIssueById.fulfilled, (state, action) => {
      state.isLoadingIssue = false;
      state.currentIssue = action.payload.data;

      if (action.payload.data && action.payload.data.data) {
        const issueData = action.payload.data.data;
        const problemId = issueData.problem_id.toString();
        state.issuesById[problemId] = issueData;
      }
    });
    builder.addCase(fetchPublicIssueById.rejected, (state, action) => {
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
          state.userIssues.data = state.userIssues.data.map((issue) =>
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

    builder.addCase(fetchIssues.pending, (state) => {
      state.isLoadingIssuesList = true;
      state.error = null;
    });
    builder.addCase(fetchIssues.fulfilled, (state, action) => {
      state.isLoadingIssuesList = false;
      state.issuesList = action.payload;

      // Cache fetched issues by ID for potential reuse
      if (action.payload && action.payload.data) {
        action.payload.data.forEach((issue) => {
          state.issuesById[issue.problem_id.toString()] = issue;
        });
      }
    });
    builder.addCase(fetchIssues.rejected, (state, action) => {
      state.isLoadingIssuesList = false;
      state.error = action.payload as string;
    });

    builder.addCase(likeIssue.fulfilled, (state, action) => {
      // Update like status in all relevant places
      const issueId = action.meta.arg;
      const newLikeStatus = action.payload.likes;

      // Update in issuesById
      if (state.issuesById[issueId]) {
        const issue = state.issuesById[issueId];
        if ("problem" in issue) {
          issue.problem.likes = newLikeStatus;
        } else if ("data" in issue) {
          issue.data.likes = newLikeStatus;
        } else {
          issue.likes = newLikeStatus;
        }
      }

      // Update in currentIssue if it's the same issue
      if (state.currentIssue) {
        if ("data" in state.currentIssue && state.currentIssue.data) {
          if (state.currentIssue.data.problem_id.toString() === issueId) {
            state.currentIssue.data.likes = newLikeStatus;
          }
        } else if (
          "problem" in state.currentIssue &&
          state.currentIssue.problem.problem_id.toString() === issueId
        ) {
          state.currentIssue.problem.likes = newLikeStatus;
        } else if (
          "problem_id" in state.currentIssue &&
          state.currentIssue.problem_id.toString() === issueId
        ) {
          state.currentIssue.likes = newLikeStatus;
        }
      }

      // Update in issuesList if present
      if (state.issuesList && state.issuesList.data) {
        state.issuesList.data = state.issuesList.data.map((issue) =>
          issue.problem_id.toString() === issueId
            ? { ...issue, likes: newLikeStatus }
            : issue
        );
      }

      // Update in userIssues if present
      if (state.userIssues && state.userIssues.data) {
        state.userIssues.data = state.userIssues.data.map((issue) =>
          issue.problem_id.toString() === issueId
            ? { ...issue, likes: newLikeStatus }
            : issue
        );
      }
    });

    builder.addCase(fetchIssueComments.pending, (state) => {
      state.isLoadingComments = true;
    });
    builder.addCase(fetchIssueComments.fulfilled, (state, action) => {
      state.isLoadingComments = false;
      state.comments = action.payload;
    });
    builder.addCase(fetchIssueComments.rejected, (state) => {
      state.isLoadingComments = false;
    });

    builder.addCase(addIssueComment.pending, (state) => {
      state.isSubmitting = true;
    });
    builder.addCase(addIssueComment.fulfilled, (state) => {
      state.isSubmitting = false;

      // Обновляем счетчик комментариев в текущем issue
      if (state.currentIssue) {
        if ("data" in state.currentIssue && state.currentIssue.data) {
          state.currentIssue.data.comments_count =
            (state.currentIssue.data.comments_count || 0) + 1;
        } else if ("problem" in state.currentIssue) {
          state.currentIssue.problem.comments_count =
            (state.currentIssue.problem.comments_count || 0) + 1;
        } else if ("problem_id" in state.currentIssue) {
          state.currentIssue.comments_count =
            (state.currentIssue.comments_count || 0) + 1;
        }
      }
    });
    builder.addCase(addIssueComment.rejected, (state) => {
      state.isSubmitting = false;
    });
  },
});

export const { resetIssueState, clearCurrentIssue } = issuesSlice.actions;
export default issuesSlice.reducer;
