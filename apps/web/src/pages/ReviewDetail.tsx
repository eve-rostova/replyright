import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';

// TODO: replace with data from dashboard state / API
const MOCK_REVIEWS: Record<string, any> = {
  '1': {
    id: '1',
    authorName: 'Ravi Kumar',
    rating: 2,
    text: 'Food was cold and service was slow. Very disappointing for a Saturday evening.',
    publishedAt: '2025-03-15',
    googleReviewName: 'accounts/123/locations/456/reviews/789',
  },
  '2': {
    id: '2',
    authorName: 'Priya S',
    rating: 5,
    text: 'Amazing food and great ambience! Will definitely come back with family.',
    publishedAt: '2025-03-14',
    googleReviewName: 'accounts/123/locations/456/reviews/790',
  },
};

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="text-yellow-400 text-lg">
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  );
}

export function ReviewDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const review = MOCK_REVIEWS[id!];

  const [reply, setReply] = useState('');
  const [refinement, setRefinement] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [showRefinement, setShowRefinement] = useState(false);
  const [approved, setApproved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-generate reply on load
  useEffect(() => {
    if (!review) return;
    generateReply();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generateReply = async (refinementNote?: string) => {
    setIsGenerating(true);
    setError(null);
    try {
      const { reply: generated } = await api.reviews.generate(review.id, {
        reviewText: review.text,
        authorName: review.authorName,
        rating: review.rating,
        tonePreference: 'friendly', // TODO: pull from user settings
        refinementNote,
      });
      setReply(generated);
      setRefinement('');
      setShowRefinement(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate reply');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefine = async () => {
    if (!refinement.trim()) return;
    await generateReply(refinement);
  };

  const handleApprove = async () => {
    setIsApproving(true);
    setError(null);
    try {
      // TODO: get real accessToken from auth context
      await api.reviews.approve(review.id, {
        finalReply: reply,
        googleReviewName: review.googleReviewName,
        accessToken: 'DEMO_TOKEN',
      });
      setApproved(true);
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post reply');
    } finally {
      setIsApproving(false);
    }
  };

  if (!review) {
    return (
      <div className="p-6 text-center text-gray-500">Review not found.</div>
    );
  }

  if (approved) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6">
        <div className="text-5xl mb-4">✅</div>
        <h2 className="text-2xl font-bold mb-2">Reply posted!</h2>
        <p className="text-gray-400 text-center">Your reply is now live on Google.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto flex flex-col">
      {/* Header */}
      <div className="bg-white px-6 py-4 border-b border-gray-100 flex items-center gap-3">
        <button onClick={() => navigate('/dashboard')} className="text-gray-400 text-xl">←</button>
        <h1 className="font-bold text-lg">Review from {review.authorName}</h1>
      </div>

      <div className="px-6 py-6 flex-1 flex flex-col gap-5">
        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 text-red-600 text-sm">
            ⚠️ {error}
          </div>
        )}

        {/* Review card */}
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold">{review.authorName}</span>
            <StarRating rating={review.rating} />
          </div>
          <p className="text-gray-600">{review.text}</p>
          <p className="text-xs text-gray-400 mt-2">{review.publishedAt}</p>
        </div>

        {/* Suggested reply */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              Suggested Reply
            </h2>
            <span className="text-xs text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full">AI</span>
          </div>

          {isGenerating && !reply ? (
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-blue-400 text-sm animate-pulse">
              ✨ Generating your reply...
            </div>
          ) : (
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
              <p className="text-gray-800 leading-relaxed">{reply}</p>
            </div>
          )}
        </div>

        {/* Refinement loop */}
        {!isGenerating && reply && (
          showRefinement ? (
            <div>
              <p className="text-sm text-gray-500 mb-2">What would you like to change?</p>
              <textarea
                value={refinement}
                onChange={(e) => setRefinement(e.target.value)}
                placeholder={`e.g. "Make it shorter" or "Mention we'll offer a discount"`}
                className="w-full border border-gray-300 rounded-2xl px-4 py-3 text-sm resize-none h-20 focus:outline-none focus:border-blue-500"
              />
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => { setShowRefinement(false); setRefinement(''); }}
                  className="flex-1 py-3 rounded-2xl border border-gray-200 text-gray-500 text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRefine}
                  disabled={isGenerating || !refinement.trim()}
                  className="flex-1 bg-gray-800 text-white py-3 rounded-2xl font-semibold text-sm disabled:opacity-50 transition"
                >
                  {isGenerating ? '⏳ Regenerating...' : '✨ Regenerate'}
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowRefinement(true)}
              className="text-gray-500 text-sm text-center py-2 border border-gray-200 rounded-2xl hover:bg-gray-50 transition"
            >
              ✏️ Tweak this reply
            </button>
          )
        )}
      </div>

      {/* Approve CTA — sticky bottom */}
      <div className="px-6 pb-8 pt-2 bg-gray-50">
        <button
          onClick={handleApprove}
          disabled={isApproving || isGenerating || !reply}
          className="w-full bg-green-500 text-white text-lg font-bold py-4 rounded-2xl shadow-md hover:bg-green-600 active:scale-95 transition disabled:opacity-50"
        >
          {isApproving ? '⏳ Posting...' : '✅ Approve & Post to Google'}
        </button>
      </div>
    </div>
  );
}
