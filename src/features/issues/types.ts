export interface Category {
  id: number;
  name: string;
}

export interface District {
  id: number;
  name: string;
}

export interface City {
  id: number;
  name: string;
  districts: District[];
}

export interface ProblemResources {
  categories: Category[];
  cities: City[];
}

export interface CreateIssueRequest {
  title: string;
  description: string;
  category_id: number;
  city_id: number;
  district_id: number;
  address: string;
  photos: File[];
}

export interface CreateIssueResponse {
  status: boolean;
  message: string;
}

export interface IssuesState {
  resources: ProblemResources | null;
  isLoadingResources: boolean;
  isSubmitting: boolean;
  error: string | null;
  successMessage: string | null;
}
