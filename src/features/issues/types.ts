// src/features/issues/types.ts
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

export interface UserIssue {
  problem_id: number;
  user_id: number;
  title: string;
  description: string;
  category: {
    id: number;
    name: string;
  };
  location: {
    city: {
      id: number | null;
      name: string | null;
    };
    address: string | null;
  };
  status: string;
  created_at: string;
  updated_at: string | null;
  photos: string[];
  likes: {
    liked_by_user: boolean;
    count: number;
  };
  comments_count: number;
  user: {
    name: string;
    surname: string;
    email: string;
    avatar: string;
  };
}

export interface UserIssuesResponse {
  data: UserIssue[];
  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    links: Array<{
      url: string | null;
      label: string;
      active: boolean;
    }>;
    path: string;
    per_page: number;
    to: number;
    total: number;
    all_problems_count: number;
    pending_problems_count: number;
    in_progress_problems_count: number;
    in_review_problems_count: number;
    done_problems_count: number;
    declined_problems_count: number;
  };
}

export interface IssuesState {
  resources: ProblemResources | null;
  userIssues: UserIssuesResponse | null;
  currentIssue: any | null;
  isLoadingResources: boolean;
  isLoadingIssues: boolean;
  isLoadingIssue: boolean;
  isSubmitting: boolean;
  error: string | null;
  successMessage: string | null;
}
