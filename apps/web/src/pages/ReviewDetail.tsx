import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const MOCK_REVIEWS: Record<string, any> = {
  '1': {
    id: '1',
    authorName: 'Ravi Kumar',
    rating: 2,
    text: 'Food was cold and service was slow. Very disappointing for a Saturday evening.',
    publishedAt: '2025-03-15',
  },
  '2': {
    id: '2',
    authorName: 'Priya S',
    rating: 5,
    text: 'Amazing food and great ambience! Will definitely come back with family.',
    publishedAt: '2025-03-14',
  },
};

const MOCK_REPLY =
  "Thank you for your feedback, Ravi. We're truly sorry about your experience — cold food and slow service is not what we stand for. We'd love a chance to make it right. Please DM us and we'll take care of you.";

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

  const [reply, setReply] = useState(MOCK_REPLY);
  const [refinement, setRefinement] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [showRefinement, setShowRefinement] = useState(false);
  const [approved, setApproved] = useState(false);

  if (!review) return <div className="p-6">Review not found</div>;

  const handleRefine = async () => {
    if (!refinement.trim()) return;
    setIsGenerating(true);
    // TODO: call API /reviews/:id/generate with refinementNote
    await new Promise((r) => setTimeout(r, 1500)); // mock delay
    setReply(reply + ' [refined based on: ' + refinement + ']');
    setRefinement('');
    setShowRefinement(false);
    setIsGenerating(false);
  };

  const handleApprove = async () => {
    setIsApproving(true);
    // TODO: call API /reviews/:id/approve
    await new Promise((r) => setTimeout(r, 1200)); // mock delay
    setApproved(true);
    setIsApproving(false);
    setTimeout(() => navigate('/dashboard'), 1500);
  };

  if (approved) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white px-6">
        <div className="text-5xl mb-4">✅</div>
        <h2 className="text-2xl font-bold mb-2">Reply posted!</h2>
        <p className="text-gray-400 text-center">Your reply has been published on Google.</p>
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
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
            <p className="text-gray-800 leading-relaxed">{reply}</p>
          </div>
        </div>

        {/* Refinement */}
        {showRefinement ? (
          <div>
            <p className="text-sm text-gray-500 mb-2">What would you like to change?</p>
            <textarea
              value={refinement}
              onChange={(e) => setRefinement(e.target.value)}
              placeholder='e.g. "Make it shorter" or "Mention we'll offer a discount"'
              className="w-full border border-gray-300 rounded-2xl px-4 py-3 text-sm resize-none h-20 focus:outline-none focus:border-blue-500"
            />
            <button
              onClick={handleRefine}
              disabled={isGenerating || !refinement.trim()}
              className="mt-2 w-full bg-gray-800 text-white py-3 rounded-2xl font-semibold disabled:opacity-50 transition"
            >
              {isGenerating ? '⏳ Regenerating...' : '✨ Regenerate Reply'}
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowRefinement(true)}
            className="text-gray-500 text-sm text-center py-2 border border-gray-200 rounded-2xl hover:bg-gray-50 transition"
          >
            ✏️ Tweak this reply
          </button>
        )}
      </div>

      {/* Approve CTA — sticky bottom */}
      <div className="px-6 pb-8 pt-2 bg-gray-50">
        <button
          onClick={handleApprove}
          disabled={isApproving}
          className="w-full bg-green-500 text-white text-lg font-bold py-4 rounded-2xl shadow-md hover:bg-green-600 active:scale-95 transition disabled:opacity-50"
        >
          {isApproving ? '⏳ Posting...' : '✅ Approve & Post to Google'}
        </button>
      </div>
    </div>
  );
}
