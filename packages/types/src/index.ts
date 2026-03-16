// ─── Review ───────────────────────────────────────────────────────────────────

export interface Review {
  id: string;
  googleReviewId: string;
  businessId: string;
  authorName: string;
  rating: number; // 1–5
  text: string;
  publishedAt: string; // ISO date
  status: 'pending' | 'approved' | 'posted';
  suggestedReply?: string;
  finalReply?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Business ─────────────────────────────────────────────────────────────────

export interface Business {
  id: string;
  userId: string;
  googleLocationId: string;
  name: string;
  category?: string; // e.g. "restaurant", "salon", "clinic"
  tonePreference: 'professional' | 'friendly' | 'apologetic';
  brandDescription?: string; // short blurb fed to AI for on-brand replies
  createdAt: string;
}

// ─── User ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  googleAccessToken?: string;
  googleRefreshToken?: string;
  createdAt: string;
}

// ─── API Payloads ─────────────────────────────────────────────────────────────

export interface GenerateReplyRequest {
  reviewId: string;
  refinementNote?: string; // e.g. "make it warmer" / "mention refund policy"
}

export interface GenerateReplyResponse {
  reply: string;
}

export interface ApproveReplyRequest {
  reviewId: string;
  finalReply: string;
}

export interface ApproveReplyResponse {
  success: boolean;
  postedAt?: string;
}
