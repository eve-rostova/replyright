const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8787';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error((data as { error?: string }).error ?? 'Request failed');
  }
  return data as T;
}

export const api = {
  reviews: {
    list: () => request<{ reviews: any[] }>('/reviews'),

    generate: (
      id: string,
      payload: {
        reviewText: string;
        authorName: string;
        rating: number;
        tonePreference?: string;
        brandDescription?: string;
        refinementNote?: string;
      }
    ) =>
      request<{ reply: string }>(`/reviews/${id}/generate`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    approve: (
      id: string,
      payload: {
        finalReply: string;
        googleReviewName: string;
        accessToken: string;
      }
    ) =>
      request<{ success: boolean; postedAt: string }>(`/reviews/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },
};
