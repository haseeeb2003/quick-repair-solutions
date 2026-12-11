import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import SmartGuideBar from './components/SmartGuideBar';
import LocationModal from './components/LocationModal';
import PlatformCallModal from './components/PlatformCallModal';
import Footer from './components/Footer';

const HomePage = lazy(() => import('./pages/HomePage'));
const ExplorePage = lazy(() => import('./pages/ExplorePage'));
const UstadProfilePage = lazy(() => import('./pages/UstadProfilePage'));
const ServiceDetailPage = lazy(() => import('./pages/ServiceDetailPage'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MessagesPage = lazy(() => import('./pages/MessagesPage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const SavedPage = lazy(() => import('./pages/SavedPage'));
const ProfileSettingsPage = lazy(() => import('./pages/ProfileSettingsPage'));

const HowItWorksPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.HowItWorksPage }))
);
const AboutPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.ContactPage }))
);
const HelpPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.HelpPage }))
);
const TrustSafetyPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.TrustSafetyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.TermsPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.PrivacyPage }))
);
const NotAuthorizedPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.NotAuthorizedPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/InfoPages').then((m) => ({ default: m.NotFoundPage }))
);

function PageLoader() {
  return (
    <div className="qrs-container" style={{ padding: '36px 20px' }}>
      <div className="skeleton" style={{ height: '280px' }} />
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, authLoading } = useApp();
  const location = useLocation();
  if (authLoading) return <PageLoader />;
  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  return children;
}

function AdminRoute({ children }) {
  const { user, authLoading } = useApp();
  const location = useLocation();
  if (authLoading) return <PageLoader />;
  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  if (user.role !== 'admin') {
    return <Navigate to="/not-authorized" replace />;
  }
  return children;
}

function LegacyProviderRedirect() {
  const { id } = useParams();
  return <Navigate to={`/provider/${id}`} replace />;
}

export default function App() {
  const { toast } = useApp();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <SmartGuideBar />
      <LocationModal />
      <PlatformCallModal />

      <main style={{ flex: 1 }}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/services" element={<ExplorePage />} />
            <Route path="/services/:id" element={<ServiceDetailPage />} />
            <Route path="/ustad/:id" element={<LegacyProviderRedirect />} />
            <Route path="/provider/:id" element={<UstadProfilePage />} />

            <Route
              path="/book/:providerId"
              element={
                <ProtectedRoute>
                  <BookingPage />
                </ProtectedRoute>
              }
            />

            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            <Route
              path="/saved"
              element={
                <ProtectedRoute>
                  <SavedPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings/profile"
              element={
                <ProtectedRoute>
                  <ProfileSettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings/:id"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/messages"
              element={
                <ProtectedRoute>
                  <MessagesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/messages/:conversationId"
              element={
                <ProtectedRoute>
                  <MessagesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminPage />
                </AdminRoute>
              }
            />

            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/trust-safety" element={<TrustSafetyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/not-authorized" element={<NotAuthorizedPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />

      {toast && (
        <div className={`qrs-toast ${toast.type === 'error' ? 'error' : ''}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
