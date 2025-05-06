import {
  createSlice,
  createAsyncThunk,
  createSelector,
  createAction,
} from "@reduxjs/toolkit";
import * as issuesService from "./issuesService";
import {
  CreateIssueRequest,
  IssuesState,
  IssueFilters,
  UserIssue,
  IssueData,
  ProblemResponseWithData,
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

export const updateIssueLikeStatus = createAction<{
  issueId: string;
  liked: boolean;
  count: number;
}>("issues/updateIssueLikeStatus");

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

export const assignModerator = createAsyncThunk(
  "issues/assignModerator",
  async (
    { issueId, moderatorId }: { issueId: string; moderatorId: string },
    { rejectWithValue }
  ) => {
    try {
      return await issuesService.assignModerator(issueId, moderatorId);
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
      return rejectWithValue({ message: "Failed to assign moderator" });
    }
  }
);

export const rejectIssue = createAsyncThunk(
  "issues/rejectIssue",
  async (
    { issueId, comment }: { issueId: string; comment: string },
    { rejectWithValue }
  ) => {
    try {
      return await issuesService.rejectIssue(issueId, comment);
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
      return rejectWithValue({ message: "Failed to reject issue" });
    }
  }
);

// New thunk for completing an issue by a moderator
export const completeIssue = createAsyncThunk(
  "issues/completeIssue",
  async (
    { issueId, formData }: { issueId: string; formData: FormData },
    { rejectWithValue }
  ) => {
    try {
      return await issuesService.completeIssue({ issueId, formData });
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
      return rejectWithValue({ message: "Failed to complete issue" });
    }
  }
);

// New thunk for admin completing an issue
export const adminCompleteIssue = createAsyncThunk(
  "issues/adminCompleteIssue",
  async (
    { issueId, comment }: { issueId: string; comment: string },
    { rejectWithValue }
  ) => {
    try {
      return await issuesService.adminCompleteIssue(issueId, comment);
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
      return rejectWithValue({ message: "Failed to complete issue" });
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
    builder
      .addCase(updateIssueLikeStatus, (state, action) => {
        const { issueId, liked, count } = action.payload;
        const likeStatus = { liked_by_user: liked, count };

        if (state.currentIssue) {
          if ("data" in state.currentIssue && state.currentIssue.data) {
            if (state.currentIssue.data.problem_id?.toString() === issueId) {
              state.currentIssue.data.likes = likeStatus;
            }
          } else if (
            "problem" in state.currentIssue &&
            state.currentIssue.problem.problem_id?.toString() === issueId
          ) {
            state.currentIssue.problem.likes = likeStatus;
          } else if (
            "problem_id" in state.currentIssue &&
            state.currentIssue.problem_id?.toString() === issueId
          ) {
            state.currentIssue.likes = likeStatus;
          }
        }

        if (state.issuesById[issueId]) {
          const issue = state.issuesById[issueId];
          if ("problem" in issue) {
            issue.problem.likes = likeStatus;
          } else if ("data" in issue) {
            issue.data.likes = likeStatus;
          } else if ("problem_id" in issue) {
            issue.likes = likeStatus;
          }
        }

        if (state.issuesList && state.issuesList.data) {
          state.issuesList.data = state.issuesList.data.map((issue) =>
            issue.problem_id?.toString() === issueId
              ? { ...issue, likes: likeStatus }
              : issue
          );
        }

        if (state.userIssues && state.userIssues.data) {
          state.userIssues.data = state.userIssues.data.map((issue) =>
            issue.problem_id?.toString() === issueId
              ? { ...issue, likes: likeStatus }
              : issue
          );
        }
      })
      .addCase(fetchProblemResources.pending, (state) => {
        state.isLoadingResources = true;
        state.error = null;
      })
      .addCase(fetchProblemResources.fulfilled, (state, action) => {
        state.isLoadingResources = false;
        state.resources = action.payload;
      })
      .addCase(fetchProblemResources.rejected, (state, action) => {
        state.isLoadingResources = false;
        state.error = action.payload as string;
      })
      .addCase(createIssue.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(createIssue.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.successMessage = action.payload.message;
      })
      .addCase(createIssue.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload as string;
      })
      .addCase(fetchUserIssues.pending, (state) => {
        state.isLoadingIssues = true;
        state.error = null;
      })
      .addCase(fetchUserIssues.fulfilled, (state, action) => {
        state.isLoadingIssues = false;
        state.userIssues = action.payload;
        state.lastFetchedAt = Date.now();

        if (action.payload && action.payload.data) {
          action.payload.data.forEach((issue: UserIssue) => {
            state.issuesById[issue.problem_id.toString()] = { problem: issue };
          });
        }
      })
      .addCase(fetchUserIssues.rejected, (state, action) => {
        state.isLoadingIssues = false;
        state.error = action.payload as string;
      })
      .addCase(deleteIssue.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(deleteIssue.fulfilled, (state, action) => {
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
      })
      .addCase(deleteIssue.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload as string;
      })
      .addCase(getIssueById.pending, (state) => {
        state.isLoadingIssue = true;
        state.error = null;
      })
      .addCase(getIssueById.fulfilled, (state, action) => {
        state.isLoadingIssue = false;

        if (!action.payload.fromCache || !state.currentIssue) {
          state.currentIssue = action.payload.data;
        }

        const issueData = action.payload.data as IssueData;
        let problemId: string;

        if ("problem" in issueData) {
          problemId = issueData.problem.problem_id.toString();
        } else if ("data" in issueData && issueData.data) {
          problemId = issueData.data.problem_id.toString();
        } else if ("problem_id" in issueData) {
          problemId = issueData.problem_id.toString();
        } else {
          return;
        }

        state.issuesById[problemId] = issueData;
      })
      .addCase(getIssueById.rejected, (state, action) => {
        state.isLoadingIssue = false;
        state.error = action.payload as string;
      })
      .addCase(fetchPublicIssueById.pending, (state) => {
        state.isLoadingIssue = true;
        state.error = null;
      })
      .addCase(fetchPublicIssueById.fulfilled, (state, action) => {
        state.isLoadingIssue = false;
        state.currentIssue = action.payload.data;

        if (action.payload.data && "data" in action.payload.data) {
          const responseWithData = action.payload
            .data as ProblemResponseWithData;
          if (responseWithData.data) {
            const issueData = responseWithData.data;
            const problemId = issueData.problem_id.toString();
            state.issuesById[problemId] = responseWithData;
          }
        }
      })
      .addCase(fetchPublicIssueById.rejected, (state, action) => {
        state.isLoadingIssue = false;
        state.error = action.payload as string;
      })
      .addCase(updateIssue.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(updateIssue.fulfilled, (state, action) => {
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
      })
      .addCase(updateIssue.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload as string;
      })
      .addCase(fetchIssues.pending, (state) => {
        state.isLoadingIssuesList = true;
        state.error = null;
      })
      .addCase(fetchIssues.fulfilled, (state, action) => {
        state.isLoadingIssuesList = false;
        state.issuesList = action.payload;

        if (action.payload && action.payload.data) {
          action.payload.data.forEach((issue) => {
            state.issuesById[issue.problem_id.toString()] =
              issue as unknown as IssueData;
          });
        }
      })
      .addCase(fetchIssues.rejected, (state, action) => {
        state.isLoadingIssuesList = false;
        state.error = action.payload as string;
      })
      .addCase(likeIssue.fulfilled, (state, action) => {
        const issueId = action.meta.arg;
        const newLikeStatus = action.payload.likes;

        if (state.issuesById[issueId]) {
          const issue = state.issuesById[issueId];
          if ("problem" in issue) {
            issue.problem.likes = newLikeStatus;
          } else if ("data" in issue && issue.data) {
            issue.data.likes = newLikeStatus;
          } else if ("problem_id" in issue) {
            issue.likes = newLikeStatus;
          }
        }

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

        if (state.issuesList && state.issuesList.data) {
          state.issuesList.data = state.issuesList.data.map((issue) =>
            issue.problem_id.toString() === issueId
              ? { ...issue, likes: newLikeStatus }
              : issue
          );
        }

        if (state.userIssues && state.userIssues.data) {
          state.userIssues.data = state.userIssues.data.map((issue) =>
            issue.problem_id.toString() === issueId
              ? { ...issue, likes: newLikeStatus }
              : issue
          );
        }
      })
      .addCase(fetchIssueComments.pending, (state) => {
        state.isLoadingComments = true;
      })
      .addCase(fetchIssueComments.fulfilled, (state, action) => {
        state.isLoadingComments = false;
        state.comments = action.payload;
      })
      .addCase(fetchIssueComments.rejected, (state) => {
        state.isLoadingComments = false;
      })
      .addCase(addIssueComment.pending, (state) => {
        state.isSubmitting = true;
      })
      .addCase(addIssueComment.fulfilled, (state) => {
        state.isSubmitting = false;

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
      })
      .addCase(addIssueComment.rejected, (state) => {
        state.isSubmitting = false;
      })
      .addCase(assignModerator.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(assignModerator.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.successMessage = "Moderator assigned successfully";

        const issueId = action.meta.arg.issueId;

        if (state.currentIssue) {
          if ("data" in state.currentIssue && state.currentIssue.data) {
            if (state.currentIssue.data.problem_id.toString() === issueId) {
              state.currentIssue.data.status = "in_progress";
            }
          } else if (
            "problem" in state.currentIssue &&
            state.currentIssue.problem.problem_id.toString() === issueId
          ) {
            state.currentIssue.problem.status = "in_progress";
          } else if (
            "problem_id" in state.currentIssue &&
            state.currentIssue.problem_id.toString() === issueId
          ) {
            state.currentIssue.status = "in_progress";
          }
        }

        if (state.issuesById[issueId]) {
          const issue = state.issuesById[issueId];
          if ("problem" in issue) {
            issue.problem.status = "in_progress";
          } else if ("data" in issue && issue.data) {
            issue.data.status = "in_progress";
          } else if ("problem_id" in issue) {
            issue.status = "in_progress";
          }
        }

        if (state.userIssues && state.userIssues.data) {
          state.userIssues.data = state.userIssues.data.map((issue) =>
            issue.problem_id.toString() === issueId
              ? { ...issue, status: "in_progress" }
              : issue
          );
        }
      })
      .addCase(assignModerator.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload as string;
      })
      .addCase(rejectIssue.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(rejectIssue.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.successMessage = "Issue rejected successfully";

        const issueId = action.meta.arg.issueId;

        if (state.currentIssue) {
          if ("data" in state.currentIssue && state.currentIssue.data) {
            if (state.currentIssue.data.problem_id.toString() === issueId) {
              state.currentIssue.data.status = "declined";
            }
          } else if (
            "problem" in state.currentIssue &&
            state.currentIssue.problem.problem_id.toString() === issueId
          ) {
            state.currentIssue.problem.status = "declined";
          } else if (
            "problem_id" in state.currentIssue &&
            state.currentIssue.problem_id.toString() === issueId
          ) {
            state.currentIssue.status = "declined";
          }
        }

        if (state.issuesById[issueId]) {
          const issue = state.issuesById[issueId];
          if ("problem" in issue) {
            issue.problem.status = "declined";
          } else if ("data" in issue && issue.data) {
            issue.data.status = "declined";
          } else if ("problem_id" in issue) {
            issue.status = "declined";
          }
        }

        if (state.userIssues && state.userIssues.data) {
          state.userIssues.data = state.userIssues.data.map((issue) =>
            issue.problem_id.toString() === issueId
              ? { ...issue, status: "declined" }
              : issue
          );
        }
      })
      .addCase(rejectIssue.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload as string;
      })
      // Complete issue (moderator)
      .addCase(completeIssue.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(completeIssue.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.successMessage = "Issue marked as completed successfully";

        const issueId = action.meta.arg.issueId;

        if (state.currentIssue) {
          if ("data" in state.currentIssue && state.currentIssue.data) {
            if (state.currentIssue.data.problem_id.toString() === issueId) {
              state.currentIssue.data.status = "in_review";
            }
          } else if (
            "problem" in state.currentIssue &&
            state.currentIssue.problem.problem_id.toString() === issueId
          ) {
            state.currentIssue.problem.status = "in_review";
          } else if (
            "problem_id" in state.currentIssue &&
            state.currentIssue.problem_id.toString() === issueId
          ) {
            state.currentIssue.status = "in_review";
          }
        }

        if (state.issuesById[issueId]) {
          const issue = state.issuesById[issueId];
          if ("problem" in issue) {
            issue.problem.status = "in_review";
          } else if ("data" in issue && issue.data) {
            issue.data.status = "in_review";
          } else if ("problem_id" in issue) {
            issue.status = "in_review";
          }
        }

        if (state.userIssues && state.userIssues.data) {
          state.userIssues.data = state.userIssues.data.map((issue) =>
            issue.problem_id.toString() === issueId
              ? { ...issue, status: "in_review" }
              : issue
          );
        }
      })
      .addCase(completeIssue.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload as string;
      })
      // Admin complete issue
      .addCase(adminCompleteIssue.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(adminCompleteIssue.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.successMessage = "Issue approved as completed successfully";

        const issueId = action.meta.arg.issueId;

        if (state.currentIssue) {
          if ("data" in state.currentIssue && state.currentIssue.data) {
            if (state.currentIssue.data.problem_id.toString() === issueId) {
              state.currentIssue.data.status = "done";
            }
          } else if (
            "problem" in state.currentIssue &&
            state.currentIssue.problem.problem_id.toString() === issueId
          ) {
            state.currentIssue.problem.status = "done";
          } else if (
            "problem_id" in state.currentIssue &&
            state.currentIssue.problem_id.toString() === issueId
          ) {
            state.currentIssue.status = "done";
          }
        }

        if (state.issuesById[issueId]) {
          const issue = state.issuesById[issueId];
          if ("problem" in issue) {
            issue.problem.status = "done";
          } else if ("data" in issue && issue.data) {
            issue.data.status = "done";
          } else if ("problem_id" in issue) {
            issue.status = "done";
          }
        }

        if (state.userIssues && state.userIssues.data) {
          state.userIssues.data = state.userIssues.data.map((issue) =>
            issue.problem_id.toString() === issueId
              ? { ...issue, status: "done" }
              : issue
          );
        }
      })
      .addCase(adminCompleteIssue.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload as string;
      });
  },
});

export const { resetIssueState, clearCurrentIssue } = issuesSlice.actions;
export default issuesSlice.reducer;
