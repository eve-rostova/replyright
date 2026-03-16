import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const TONES = [
  { value: 'friendly', label: '😊 Friendly', desc: 'Warm and personal' },
  { value: 'professional', label: '💼 Professional', desc: 'Polished and formal' },
  { value: 'apologetic', label: '🙏 Apologetic', desc: 'Empathetic for tough reviews' },
];

export function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [tone, setTone] = useState('friendly');
  const [brandNote, setBrandNote] = useState('');

  const connectGoogle = () => {
    // Redirect to backend OAuth flow
    window.location.href = `${import.meta.env.VITE_API_URL}/auth/google`;
  };

  return (
    <div className="min-h-screen flex flex-col px-6 py-10 bg-white max-w-md mx-auto">
      {/* Step indicator */}
      <div className="flex gap-2 mb-8">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              s <= step ? 'bg-blue-600' : 'bg-gray-200'
            }`}
          />
        ))}
      </div>

      {step === 1 && (
        <div className="flex-1 flex flex-col justify-center">
          <h2 className="text-2xl font-bold mb-2">Connect your Google account</h2>
          <p className="text-gray-500 mb-8">
            We'll fetch your reviews and post approved replies automatically. Read-only until you approve.
          </p>
          <button
            onClick={connectGoogle}
            className="flex items-center justify-center gap-3 border border-gray-300 rounded-2xl py-4 text-gray-800 font-semibold hover:bg-gray-50 transition"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-6 h-6" alt="Google" />
            Continue with Google
          </button>
          <button onClick={() => setStep(2)} className="mt-4 text-blue-600 text-sm text-center">
            Skip for now (demo mode)
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="flex-1 flex flex-col justify-center">
          <h2 className="text-2xl font-bold mb-2">Choose your reply tone</h2>
          <p className="text-gray-500 mb-6">How should your replies sound?</p>
          <div className="flex flex-col gap-3 mb-8">
            {TONES.map((t) => (
              <button
                key={t.value}
                onClick={() => setTone(t.value)}
                className={`flex items-center justify-between border-2 rounded-2xl px-5 py-4 transition ${
                  tone === t.value ? 'border-blue-600 bg-blue-50' : 'border-gray-200'
                }`}
              >
                <div className="text-left">
                  <p className="font-semibold">{t.label}</p>
                  <p className="text-sm text-gray-400">{t.desc}</p>
                </div>
                {tone === t.value && <span className="text-blue-600 text-xl">✓</span>}
              </button>
            ))}
          </div>
          <button
            onClick={() => setStep(3)}
            className="bg-blue-600 text-white text-lg font-semibold py-4 rounded-2xl hover:bg-blue-700 transition"
          >
            Next
          </button>
        </div>
      )}

      {step === 3 && (
        <div className="flex-1 flex flex-col justify-center">
          <h2 className="text-2xl font-bold mb-2">Tell us about your business</h2>
          <p className="text-gray-500 mb-6">
            One sentence. This helps us write replies that sound like you.
          </p>
          <textarea
            value={brandNote}
            onChange={(e) => setBrandNote(e.target.value)}
            placeholder="e.g. We're a family-run Indian restaurant in Chennai known for authentic home cooking."
            className="border border-gray-300 rounded-2xl px-4 py-3 text-base resize-none h-28 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-6 bg-blue-600 text-white text-lg font-semibold py-4 rounded-2xl hover:bg-blue-700 transition"
          >
            Go to Dashboard →
          </button>
        </div>
      )}
    </div>
  );
}
