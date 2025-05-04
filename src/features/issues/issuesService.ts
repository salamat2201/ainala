// src/features/issues/issuesService.ts
import api from "@/lib/api";
import {
  CreateIssueRequest,
  CreateIssueResponse,
  ProblemResources,
  UserIssuesResponse,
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

  // Append each photo
  issueData.photos.forEach((photo) => {
    formData.append("photos[]", photo);
  });

  const response = await api.post("/problems", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};
