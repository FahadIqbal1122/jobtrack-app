// Shapes of the JSON the Spring Boot API sends and receives.

export const STATUSES = ['WISHLIST', 'APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  WISHLIST: 'Wishlist',
  APPLIED: 'Applied',
  INTERVIEW: 'Interview',
  OFFER: 'Offer',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
};

export interface User {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
}

export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface StatusEvent {
  fromStatus: Status | null;
  toStatus: Status;
  changedAt: string;
}

export interface Application {
  id: string;
  company: string;
  role: string;
  location: string | null;
  jobUrl: string | null;
  source: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  status: Status;
  appliedAt: string | null; // "YYYY-MM-DD"
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  events?: StatusEvent[]; // only on single-application responses
}

export interface Stats {
  total: number;
  byStatus: Record<Status, number>;
  perWeek: { weekStart: string; count: number }[]; // last 8 weeks, oldest first
  applied: number; // everything except WISHLIST
  responded: number; // INTERVIEW + OFFER + REJECTED
  responseRate: number | null; // 0..1, null when nothing applied yet
}

/** Body for POST (all optional except company/role) and PATCH (everything optional). */
export interface ApplicationInput {
  company?: string;
  role?: string;
  location?: string;
  jobUrl?: string;
  source?: string;
  salaryMin?: number;
  salaryMax?: number;
  status?: Status;
  appliedAt?: string;
  notes?: string;
}
