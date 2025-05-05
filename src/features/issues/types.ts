// Добавляем IssueStatus тип
export type IssueStatus = "in_progress" | "in_review" | "done" | "pending" | "declined";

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
    district?: {
      id: number | null;
      name: string | null;
    };
    address: string | null;
    coordinates?: {
      lat: string;
      lng: string;
    };
  };
  status: IssueStatus;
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
    surname: string | null;
    email: string;
    avatar: string | null;
  };
  responsible?: string;
  report?: {
    description: string | null;
    assigned_at: string;
    submitted_at: string;
    confirmed_at: string;
    moderator: {
      id: number;
      name: string;
      surname: string | null;
      email: string;
      avatar: string | null;
    };
    photos: string[];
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

interface Category {
  id: number;
  name: string;
}

interface LocationCoordinates {
  lat: string;
  lng: string;
}

interface Location {
  city: { id: number; name: string };
  district?: { id: number; name: string };
  address: string;
  coordinates?: LocationCoordinates;
}

interface Likes {
  liked_by_user: boolean;
  count: number;
}

interface User {
  name: string;
  surname: string | null;
  email: string;
  avatar: string | null;
}

interface Moderator {
  id: number;
  name: string;
  surname: string | null;
  email: string;
  avatar: string | null;
}

interface Report {
  description: string | null;
  assigned_at: string;
  submitted_at: string;
  confirmed_at: string;
  moderator: Moderator;
  photos: string[];
}

export interface ProblemResponse {
  problem_id: number;
  user_id: number;
  title: string;
  description: string;
  category: Category;
  location: Location;
  status: IssueStatus;
  created_at: string;
  updated_at: string;
  photos: string[];
  likes: Likes;
  comments_count: number;
  user: User;
  responsible?: string;
  report?: Report;
}

export interface ProblemWrapper {
  problem: UserIssue;
}

export type IssueData = ProblemResponse | ProblemWrapper;

export interface IssuesState {
  resources: ProblemResources | null;
  userIssues: UserIssuesResponse | null;
  currentIssue: IssueData | null;
  issuesById: Record<string, IssueData>;
  issuesList: IssueResponse | null;
  isLoadingResources: boolean;
  isLoadingIssues: boolean;
  isLoadingIssue: boolean;
  isLoadingIssuesList: boolean;
  isSubmitting: boolean;
  error: string | null;
  successMessage: string | null;
  lastFetchedAt: number | null;
  comments: Comment[];
  isLoadingComments: boolean;
}

export interface UpdateIssueResponse {
  status: boolean;
  problem: UserIssue;
}

export interface IssueCategory {
  id: number | null;
  name: string | null;
}

export interface IssueLocation {
  city: {
    id: number | null;
    name: string | null;
  };
  district?: {
    id: number | null;
    name: string | null;
  };
  address: string | null;
  coordinates?: {
    lat: string;
    lng: string;
  };
}

export interface IssueUser {
  name: string;
  surname: string | null;
  email: string;
  avatar: string | null;
}

export interface IssueLikes {
  liked_by_user: boolean;
  count: number;
}

export interface Issue {
  problem_id: number;
  user_id: number;
  title: string;
  description: string;
  category: IssueCategory;
  location: IssueLocation;
  status: IssueStatus;
  created_at: string;
  updated_at: string | null;
  photos: string[];
  likes: IssueLikes;
  comments_count: number;
  user: IssueUser;
  responsible?: string;
  report?: Report;
}

export interface IssueResponse {
  data: Issue[];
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

export interface IssueFilters {
  status?: IssueStatus;
  category_id?: string;
  city_id?: string;
  district_id?: string;
  search?: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  sort?: 'asc' | 'desc';
}

export interface Comment {
  id: string;
  problem_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  user: {
    name: string;
    surname: string | null;
    email: string;
    avatar: string | null;
  };
}