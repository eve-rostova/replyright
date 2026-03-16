import { useNavigate } from 'react-router-dom';

export function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-white">
      {/* Logo */}
      <div className="text-4xl mb-4">✉️⭐</div>

      {/* Headline */}
      <h1 className="text-3xl font-bold text-center text-gray-900 mb-3">
        Reply to reviews in seconds
      </h1>
      <p className="text-center text-gray-500 text-lg max-w-sm mb-10">
        Connect your Google Business account. We suggest smart replies. You approve in one tap.
      </p>

      {/* CTA */}
      <button
        onClick={() => navigate('/onboarding')}
        className="w-full max-w-xs bg-blue-600 text-white text-lg font-semibold py-4 rounded-2xl shadow-md hover:bg-blue-700 active:scale-95 transition"
      >
        Get Started — It's Free
      </button>

      <p className="mt-4 text-sm text-gray-400">No credit card needed</p>

      {/* Social proof */}
      <div className="mt-16 flex gap-8 text-center">
        <div>
          <p className="text-2xl font-bold text-gray-800">2 min</p>
          <p className="text-sm text-gray-400">to set up</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-800">1 tap</p>
          <p className="text-sm text-gray-400">to approve</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-800">100%</p>
          <p className="text-sm text-gray-400">you in control</p>
        </div>
      </div>
    </div>
  );
}
