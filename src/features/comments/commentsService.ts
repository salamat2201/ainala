// src/features/comments/commentsService.ts
import api from "@/lib/api";

// Get all comments for a problem
export const getComments = async (problemId: string) => {
  const response = await api.get(`/comments/${problemId}`);
  return response.data;
};

// Create a new comment
export const createComment = async (data: {
  problem_id: number;
  text: string;
}) => {
  const response = await api.post("/comments", data);
  return response.data;
};

// Update an existing comment
export const updateComment = async (
  id: string,
  data: { text: string; status?: boolean }
) => {
  const response = await api.put(`/comments/${id}`, data);
  return response.data;
};

// Delete a comment
export const deleteComment = async (id: string) => {
  const response = await api.delete(`/comments/${id}`);
  return response.data;
};

// Like/unlike a comment
export const likeComment = async (id: string) => {
  const response = await api.post(`/comments/${id}/like`);
  return response.data;
};
