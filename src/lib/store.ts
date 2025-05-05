// src/lib/store.ts
import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux";
import authReducer from "@/features/auth/authSlice";
import issuesReducer from "@/features/issues/issuesSlice";
import { api } from "./api-rtk";

const rootReducer = combineReducers({
  auth: authReducer,
  issues: issuesReducer,
  [api.reducerPath]: api.reducer,
});

export const store = configureStore({
  reducer: (state, action) => {
    if (action.type === "app/clearState") {
      // Reset all reducers when this action is dispatched
      return rootReducer(undefined, action);
    }
    return rootReducer(state, action);
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these specific action types
        ignoredActions: [
          "issues/createIssue/pending",
          "issues/updateIssue/pending",
        ],
        // Ignore these specific paths in actions
        ignoredActionPaths: [
          "meta.arg.photos",
          "meta.arg.data.photos",
          "payload.photos",
        ],
        // Ignore these paths in the state
        ignoredPaths: ["issues.currentData"],
      },
    }).concat(api.middleware),
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
