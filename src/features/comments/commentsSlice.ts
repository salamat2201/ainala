import { createSlice, createAsyncThunk, createAction } from "@reduxjs/toolkit";
import * as commentsService from "./commentsService";

export interface Comment {
  id: number | string;
  problem_id: number;
  user_id: number;
  text: string;
  created_at: string;
  updated_at: string;
  user?: {
    id: number;
    name: string;
    email?: string;
    surname?: string;
    photo_url?: string | null;
  };
  likes?: {
    liked_by_user: boolean;
    count: number;
  };
  isOptimistic?: boolean;
}

interface CommentsState {
  items: Comment[];
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  success: boolean;
}

interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
  message?: string;
}

const initialState: CommentsState = {
  items: [],
  isLoading: false,
  isSubmitting: false,
  error: null,
  success: false,
};

export const addOptimisticComment = createAction<{
  problem_id: number;
  text: string;
  user: {
    id: number;
    name: string;
    surname?: string;
    photo_url?: string | null;
  };
}>("comments/addOptimisticComment");

export const fetchComments = createAsyncThunk(
  "comments/fetchComments",
  async (problemId: string, { rejectWithValue }) => {
    try {
      return await commentsService.getComments(problemId);
    } catch (error: unknown) {
      const typedError = error as ApiError;
      return rejectWithValue(
        typedError.response?.data?.message || "Failed to fetch comments"
      );
    }
  }
);

export const addComment = createAsyncThunk(
  "comments/addComment",
  async (data: { problem_id: number; text: string }, { rejectWithValue }) => {
    try {
      const response = await commentsService.createComment(data);
      return response;
    } catch (error: unknown) {
      const typedError = error as ApiError;
      return rejectWithValue(
        typedError.response?.data?.message || "Failed to add comment"
      );
    }
  }
);

export const editComment = createAsyncThunk(
  "comments/editComment",
  async (data: { id: string; text: string }, { rejectWithValue }) => {
    try {
      return await commentsService.updateComment(data.id, { text: data.text });
    } catch (error: unknown) {
      const typedError = error as ApiError;
      return rejectWithValue(
        typedError.response?.data?.message || "Failed to update comment"
      );
    }
  }
);

export const removeComment = createAsyncThunk(
  "comments/removeComment",
  async (id: string, { rejectWithValue }) => {
    try {
      return await commentsService.deleteComment(id);
    } catch (error: unknown) {
      const typedError = error as ApiError;
      return rejectWithValue(
        typedError.response?.data?.message || "Failed to delete comment"
      );
    }
  }
);

export const likeComment = createAsyncThunk(
  "comments/likeComment",
  async (id: string, { rejectWithValue }) => {
    try {
      return await commentsService.likeComment(id);
    } catch (error: unknown) {
      const typedError = error as ApiError;
      return rejectWithValue(
        typedError.response?.data?.message || "Failed to like comment"
      );
    }
  }
);

const commentsSlice = createSlice({
  name: "comments",
  initialState,
  reducers: {
    resetCommentState: (state) => {
      state.error = null;
      state.success = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(addOptimisticComment, (state, action) => {
        const { problem_id, text, user } = action.payload;
        const tempId = `temp-${Date.now()}`;

        const optimisticComment: Comment = {
          id: tempId,
          problem_id,
          user_id: user.id,
          text,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          user: {
            id: user.id,
            name: user.name,
            surname: user.surname || "",
            photo_url: user.photo_url || null,
          },
          isOptimistic: true,
        };

        state.items.unshift(optimisticComment);
      })
      .addCase(fetchComments.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        state.isLoading = false;
        state.items = action.payload;
      })
      .addCase(fetchComments.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(addComment.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.success = false;
      })
      .addCase(addComment.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.success = true;

        const optimisticIndex = state.items.findIndex(
          (comment) =>
            comment.isOptimistic && comment.text === action.meta.arg.text
        );

        if (optimisticIndex !== -1) {
          state.items[optimisticIndex] = {
            ...action.payload,
            isOptimistic: false,
          };
        } else {
          state.items.unshift(action.payload);
        }
      })
      .addCase(addComment.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload as string;
        state.items = state.items.filter((comment) => !comment.isOptimistic);
      })
      .addCase(editComment.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.success = false;
      })
      .addCase(editComment.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.success = true;
        const index = state.items.findIndex(
          (comment) => comment.id.toString() === action.meta.arg.id
        );
        if (index !== -1) {
          state.items[index] = {
            ...state.items[index],
            text: action.meta.arg.text,
            updated_at: new Date().toISOString(),
          };
        }
      })
      .addCase(editComment.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload as string;
      })
      .addCase(removeComment.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
        state.success = false;
      })
      .addCase(removeComment.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.success = true;
        state.items = state.items.filter(
          (comment) => comment.id.toString() !== action.meta.arg
        );
      })
      .addCase(removeComment.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload as string;
      })
      .addCase(likeComment.fulfilled, (state, action) => {
        const commentId = action.meta.arg;
        const commentIndex = state.items.findIndex(
          (comment) => comment.id.toString() === commentId
        );

        if (commentIndex !== -1) {
          if (!state.items[commentIndex].likes) {
            state.items[commentIndex].likes = {
              liked_by_user: false,
              count: 0,
            };
          }

          state.items[commentIndex].likes = action.payload.likes;
        }
      });
  },
});

export const { resetCommentState } = commentsSlice.actions;
export default commentsSlice.reducer;
