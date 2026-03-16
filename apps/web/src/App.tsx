import { Routes, Route } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { ReviewDetail } from './pages/ReviewDetail';
import { Onboarding } from './pages/Onboarding';
import { Landing } from './pages/Landing';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/review/:id" element={<ReviewDetail />} />
    </Routes>
  );
}
