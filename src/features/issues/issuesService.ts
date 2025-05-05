// src/features/issues/issuesService.ts
import api from "@/lib/api";
import {
  CreateIssueRequest,
  CreateIssueResponse,
  ProblemResources,
  UserIssuesResponse,
  ProblemResponse,
  UpdateIssueResponse
} from "./types";

// Fetch problem resources (categories, cities, districts)
export const getProblemResources = async (): Promise<ProblemResources> => {
  const response = await api.get("/problem-resources");
  return response.data;
};

export const getUserIssues = async (): Promise<UserIssuesResponse> => {
  const response = await api.get("/user/problems");
  return response.data;
};

// Create new issue
export const createIssue = async (
  issueData: CreateIssueRequest
): Promise<CreateIssueResponse> => {
  // We need to use FormData to upload files
  const formData = new FormData();
  formData.append("title", issueData.title);
  formData.append("description", issueData.description);
  formData.append("category_id", issueData.category_id.toString());
  formData.append("city_id", issueData.city_id.toString());
  formData.append("district_id", issueData.district_id.toString());
  formData.append("address", issueData.address);

  // Append each photo with the correct field name format
  if (issueData.photos && issueData.photos.length > 0) {
    issueData.photos.forEach((photo, index) => {
      formData.append(`photos[${index}]`, photo);
    });
  }

  const response = await api.post("/problems", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

// Delete issue
export const deleteIssue = async (
  issueId: string
): Promise<{ message: string }> => {
  const response = await api.delete(`/problems/${issueId}`);
  return response.data;
};

// Get issue by ID
export const getIssueById = async (issueId: string): Promise<ProblemResponse> => {
  const response = await api.get(`/problems/${issueId}`);
  return response.data;
};


// Update issue
export const updateIssue = async (issueData: {
  id: string;
  data: Partial<CreateIssueRequest>;
}): Promise<UpdateIssueResponse> => {
  const { id, data } = issueData;

  // We need to use FormData to upload files
  const formData = new FormData();

  // Append text fields if they exist
  if (data.title) formData.append("title", data.title);
  if (data.description) formData.append("description", data.description);
  if (data.category_id)
    formData.append("category_id", data.category_id.toString());
  if (data.city_id) formData.append("city_id", data.city_id.toString());
  if (data.district_id)
    formData.append("district_id", data.district_id.toString());
  if (data.address) formData.append("address", data.address);

  // Append photos if they exist with the correct field name format
  if (data.photos && data.photos.length > 0) {
    data.photos.forEach((photo, index) => {
      formData.append(`photos[${index}]`, photo);
    });
  }

  const response = await api.post(`/problems/${id}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};
