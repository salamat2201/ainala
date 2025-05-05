import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux";
import authReducer from "@/features/auth/authSlice";
import issuesReducer from "@/features/issues/issuesSlice";
import commentsReducer from "@/features/comments/commentsSlice";
import { api } from "./api-rtk";

const rootReducer = combineReducers({
  auth: authReducer,
  issues: issuesReducer,
  comments: commentsReducer,
  [api.reducerPath]: api.reducer,
});

export const store = configureStore({
  reducer: (state, action) => {
    if (action.type === "app/clearState") {
      return rootReducer(undefined, action);
    }
    return rootReducer(state, action);
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [
          "issues/createIssue/pending",
          "issues/updateIssue/pending",
        ],
        ignoredActionPaths: [
          "meta.arg.photos",
          "meta.arg.data.photos",
          "payload.photos",
        ],
        ignoredPaths: ["issues.currentData"],
      },
    }).concat(api.middleware),
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
