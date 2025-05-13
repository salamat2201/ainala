import api from "@/lib/api";
import {
  CreateIssueRequest,
  CreateIssueResponse,
  ProblemResources,
  UserIssuesResponse,
  ProblemResponse,
  UpdateIssueResponse,
  IssueResponse,
  IssueFilters,
  Comment,
} from "./types";
import debounce from 'lodash/debounce'; 

// Add this type definition at the top of the file with other types
interface ApiError {
  message?: string;
  errors?: Record<string, string[]>;
  status?: number;
}

// Fetch problem resources (categories, cities, districts)
export const getProblemResources = async (): Promise<ProblemResources> => {
  const response = await api.get("/problem-resources");
  return response.data;
};

export const getUserIssues = async (
  isAdmin: boolean,
  isModerator: boolean
): Promise<UserIssuesResponse> => {
  let endpoint = "/user/problems";

  if (isAdmin) {
    endpoint = "/problems";
  } else if (isModerator) {
    endpoint = "/moderator/problems";
  }

  const response = await api.get(endpoint);
  return response.data;
};

// Create new issue
export const createIssue = async (
  issueData: CreateIssueRequest
): Promise<CreateIssueResponse> => {
  const formData = new FormData();
  formData.append("title", issueData.title);
  formData.append("description", issueData.description);
  formData.append("category_id", issueData.category_id.toString());
  formData.append("city_id", issueData.city_id.toString());
  formData.append("district_id", issueData.district_id.toString());
  formData.append("address", issueData.address);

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
export const getIssueById = async (
  issueId: string
): Promise<ProblemResponse> => {
  const response = await api.get(`/problems/${issueId}`);
  return response.data;
};

// Get public issue by ID
export const getPublicIssueById = async (
  issueId: string
): Promise<{ data: ProblemResponse }> => {
  const response = await api.get(`/problems/${issueId}`);
  return response.data;
};

// Update issue
export const updateIssue = async (issueData: {
  id: string;
  data: Partial<CreateIssueRequest>;
}): Promise<UpdateIssueResponse> => {
  const { id, data } = issueData;
  const formData = new FormData();

  if (data.title) formData.append("title", data.title);
  if (data.description) formData.append("description", data.description);
  if (data.category_id)
    formData.append("category_id", data.category_id.toString());
  if (data.city_id) formData.append("city_id", data.city_id.toString());
  if (data.district_id)
    formData.append("district_id", data.district_id.toString());
  if (data.address) formData.append("address", data.address);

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

// Fetch issues with filters
export const fetchIssuesList = async (
  filters: Partial<IssueFilters>
): Promise<IssueResponse> => {
  const queryParams = new URLSearchParams();

  // Only add parameters if they are defined
  if (filters.status) queryParams.append("status", filters.status);
  if (filters.search && filters.search.trim() !== '') queryParams.append("search", filters.search);
  if (filters.category_id) queryParams.append("category_id[]", filters.category_id);
  if (filters.city_id) queryParams.append("city_id", filters.city_id);
  if (filters.district_id) queryParams.append("district_id", filters.district_id);
  if (filters.from_date) queryParams.append("from_date", filters.from_date);
  if (filters.to_date) queryParams.append("to_date", filters.to_date);
  if (filters.page) queryParams.append("page", filters.page.toString());
  if (filters.sort) queryParams.append("sort", filters.sort);

  const response = await api.get(`/problems?${queryParams.toString()}`);
  return response.data;
};

// Like/unlike an issue
export const likeIssue = async (
  issueId: string
): Promise<{
  message: string;
  likes: { liked_by_user: boolean; count: number };
}> => {
  const response = await api.post(`/problems/${issueId}/like`);
  return response.data;
};

// Get comments for an issue
export const getIssueComments = async (issueId: string): Promise<Comment[]> => {
  const response = await api.get(`/problems/${issueId}/comments`);
  return response.data.data || [];
};

// Add comment to an issue
export const addIssueComment = async (
  issueId: string,
  content: string
): Promise<Comment> => {
  const response = await api.post(`/problems/${issueId}/comments`, { content });
  return response.data;
};

// Assign a moderator to an issue
export const assignModerator = async (
  issueId: string,
  moderatorId: string
): Promise<ProblemResponse> => {
  const response = await api.post(
    `/problems/${issueId}/assign-moderator/${moderatorId}`
  );
  return response.data;
};

// Reject an issue
export const rejectIssue = async (
  issueId: string,
  comment: string
): Promise<ProblemResponse> => {
  const response = await api.post(`/problems/${issueId}/admin-review`, {
    status: "declined",
    comment,
  });
  return response.data;
};

// Complete an issue (for moderator)
export const completeIssue = async (data: {
  issueId: string;
  formData: FormData;
}): Promise<ProblemResponse> => {
  const response = await api.post(
    `/problems/${data.issueId}/report`,
    data.formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
};

// Admin complete issue
export const adminCompleteIssue = async (
  issueId: string,
  comment: string
): Promise<ProblemResponse> => {
  const response = await api.post(`/problems/${issueId}/admin-review`, {
    status: "done",
    comment,
  });
  return response.data;
};

export const debouncedFetchIssuesList = debounce(async (
  filters: IssueFilters,
  callback: (response: IssueResponse) => void,
  errorCallback: (error: ApiError | Error) => void
) => {
  try {
    const response = await fetchIssuesList(filters);
    callback(response);
  } catch (error) {
    errorCallback(error as ApiError | Error);
  }
}, 300);

// Optimize the fetchIssuesList function
