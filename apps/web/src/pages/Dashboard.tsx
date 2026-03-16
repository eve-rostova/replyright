import { useNavigate } from 'react-router-dom';

const MOCK_REVIEWS = [
  {
    id: '1',
    authorName: 'Ravi Kumar',
    rating: 2,
    text: 'Food was cold and service was slow. Very disappointing.',
    publishedAt: '2025-03-15',
    status: 'pending',
  },
  {
    id: '2',
    authorName: 'Priya S',
    rating: 5,
    text: 'Amazing food and great ambience! Will come back.',
    publishedAt: '2025-03-14',
    status: 'pending',
  },
  {
    id: '3',
    authorName: 'Arjun Mehta',
    rating: 4,
    text: 'Good food but parking was difficult. Overall nice experience.',
    publishedAt: '2025-03-13',
    status: 'posted',
  },
];

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="text-yellow-400 text-base">
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  );
}

export function Dashboard() {
  const navigate = useNavigate();
  const pending = MOCK_REVIEWS.filter((r) => r.status === 'pending');
  const done = MOCK_REVIEWS.filter((r) => r.status === 'posted');

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto">
      {/* Header */}
      <div className="bg-white px-6 py-5 border-b border-gray-100 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">ReplyRight</h1>
          <p className="text-sm text-gray-400">Sharma's Dhaba</p>
        </div>
        <button className="text-gray-400 text-2xl">⚙️</button>
      </div>

      <div className="px-6 py-6">
        {/* Pending badge */}
        {pending.length > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl px-4 py-3 mb-6 flex items-center gap-3">
            <span className="text-2xl">🔔</span>
            <p className="text-orange-700 font-medium">
              {pending.length} review{pending.length > 1 ? 's' : ''} waiting for your reply
            </p>
          </div>
        )}

        {/* Pending reviews */}
        {pending.length > 0 && (
          <section className="mb-6">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Needs Reply
            </h2>
            <div className="flex flex-col gap-3">
              {pending.map((review) => (
                <button
                  key={review.id}
                  onClick={() => navigate(`/review/${review.id}`)}
                  className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-left hover:border-blue-300 transition w-full"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold">{review.authorName}</span>
                    <StarRating rating={review.rating} />
                  </div>
                  <p className="text-gray-500 text-sm line-clamp-2">{review.text}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs text-gray-400">{review.publishedAt}</span>
                    <span className="text-blue-600 text-sm font-medium">Reply →</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Done */}
        {done.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Replied
            </h2>
            <div className="flex flex-col gap-3">
              {done.map((review) => (
                <div
                  key={review.id}
                  className="bg-white rounded-2xl p-4 border border-gray-100 opacity-60"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold">{review.authorName}</span>
                    <StarRating rating={review.rating} />
                  </div>
                  <p className="text-gray-400 text-sm line-clamp-2">{review.text}</p>
                  <div className="mt-2">
                    <span className="text-xs text-green-500 font-medium">✓ Reply posted</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
