/**
 * Google Business Profile API helpers
 * Docs: https://developers.google.com/my-business/reference/rest
 */

const GBP_BASE = 'https://mybusiness.googleapis.com/v4';
const ACCOUNT_MGMT_BASE = 'https://mybusinessaccountmanagement.googleapis.com/v1';

export interface GoogleReview {
  name: string; // e.g. "accounts/123/locations/456/reviews/789"
  reviewId: string;
  reviewer: { displayName: string };
  starRating: 'ONE' | 'TWO' | 'THREE' | 'FOUR' | 'FIVE';
  comment?: string;
  createTime: string; // ISO
  reviewReply?: { comment: string; updateTime: string };
}

const STAR_TO_NUMBER: Record<string, number> = {
  ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5,
};

export function starRatingToNumber(star: string): number {
  return STAR_TO_NUMBER[star] ?? 0;
}

/** List all Google accounts for this access token */
export async function listAccounts(accessToken: string): Promise<any[]> {
  const res = await fetch(`${ACCOUNT_MGMT_BASE}/accounts`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`listAccounts failed: ${await res.text()}`);
  const data: any = await res.json();
  return data.accounts ?? [];
}

/** List locations under a given account */
export async function listLocations(accountName: string, accessToken: string): Promise<any[]> {
  const res = await fetch(`${ACCOUNT_MGMT_BASE}/${accountName}/locations`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`listLocations failed: ${await res.text()}`);
  const data: any = await res.json();
  return data.locations ?? [];
}

/** Fetch reviews for a location (unanswered first via orderBy) */
export async function fetchReviews(
  locationName: string,
  accessToken: string,
  pageToken?: string
): Promise<{ reviews: GoogleReview[]; nextPageToken?: string }> {
  const params = new URLSearchParams({ orderBy: 'updateTime desc', pageSize: '50' });
  if (pageToken) params.set('pageToken', pageToken);

  const res = await fetch(`${GBP_BASE}/${locationName}/reviews?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`fetchReviews failed: ${await res.text()}`);
  const data: any = await res.json();
  return { reviews: data.reviews ?? [], nextPageToken: data.nextPageToken };
}

/** Post a reply to a review */
export async function postReply(
  reviewName: string,
  comment: string,
  accessToken: string
): Promise<void> {
  const res = await fetch(`${GBP_BASE}/${reviewName}/reply`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ comment }),
  });
  if (!res.ok) throw new Error(`postReply failed: ${await res.text()}`);
}
