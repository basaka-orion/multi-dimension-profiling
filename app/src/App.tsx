import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import HomePage from './pages/HomePage';
import AssessmentSelectPage from './pages/AssessmentSelectPage';
import AssessmentPage from './pages/AssessmentPage';
import ReportPage from './pages/ReportPage';
import TrackingPage from './pages/TrackingPage';
import AVGPage from './pages/AVGPage';
import AVGPreQuestionnaire from './pages/AVGPreQuestionnaire';
import GamesHubPage from './pages/GamesHubPage';
import StroopGame from './games/StroopGame';
import NBackGame from './games/NBackGame';
import GoNoGoGame from './games/GoNoGoGame';
import UltimatumGame from './games/UltimatumGame';
import TrustGame from './games/TrustGame';
import PublicGoodsGame from './games/PublicGoodsGame';
import CATAssessmentPage from './pages/CATAssessmentPage';
import SocraticDialoguePage from './pages/SocraticDialoguePage';
import SharePosterPage from './pages/SharePosterPage';
import ForgePage from './pages/ForgePage';
import AuthPage from './pages/AuthPage';
import { useAssessmentStore } from './store';
import { useAuthStore } from './store/auth';
import CursorGlow from './components/CursorGlow';
import type { GameResult, StroopResult, NBackResult, GoNoGoResult, UltimatumResult, TrustResult, PublicGoodsResult } from './types';

function GameWrapper({ gameType, Component }: { gameType: GameResult['gameType']; Component: React.ComponentType<{ onComplete: (r: any) => void }> }) {
  const { saveGameResult } = useAssessmentStore();
  const handleComplete = (data: StroopResult | NBackResult | GoNoGoResult | UltimatumResult | TrustResult | PublicGoodsResult) => {
    saveGameResult({ gameType, data, completedAt: new Date().toISOString() });
  };
  return <Component onComplete={handleComplete} />;
}

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] as const } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
};

function UserHeader() {
  const { user, signOut } = useAuthStore();
  const navigate = useNavigate();

  if (!user) return (
    <div style={{
      position: 'fixed', top: 14, right: 20, zIndex: 1000,
    }}>
      <button
        onClick={() => navigate('/auth')}
        style={{
          background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 10, padding: '6px 16px', fontSize: 12,
          color: 'var(--text-tertiary)', cursor: 'pointer',
        }}
      >
        登录
      </button>
    </div>
  );

  return (
    <div style={{
      position: 'fixed', top: 14, right: 20, zIndex: 1000,
      display: 'flex', alignItems: 'center', gap: 10,
      background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(12px)',
      borderRadius: 12, padding: '6px 14px',
      border: '1px solid rgba(255,255,255,0.06)',
    }}>
      <div style={{
        width: 26, height: 26, borderRadius: 8,
        background: 'linear-gradient(135deg, #7C4DFF, #E040FB)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 12, fontWeight: 700, color: '#fff',
      }}>
        {(user.name || user.email)[0].toUpperCase()}
      </div>
      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
        {user.name || user.email.split('@')[0]}
      </span>
      <button
        onClick={async () => { await signOut(); navigate('/auth'); }}
        style={{
          background: 'none', border: 'none', cursor: 'pointer',
          fontSize: 11, color: 'var(--text-tertiary)',
        }}
      >退出</button>
    </div>
  );
}

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user && location.pathname !== '/auth') {
      navigate('/auth', { replace: true });
    }
  }, [loading, user, location.pathname, navigate]);

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(180deg, #0a0a1a 0%, #0f0c29 100%)',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 36, marginBottom: 16 }}>🔮</div>
          <p style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>加载中…</p>
        </div>
      </div>
    );
  }

  if (!user && location.pathname !== '/auth') return null;

  return <>{children}</>;
}

function AnimatedRoutes() {
  const location = useLocation();
  const initialize = useAuthStore(s => s.initialize);

  useEffect(() => { initialize(); }, [initialize]);

  return (
    <AuthGuard>
    <UserHeader />
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        style={{ minHeight: '100vh' }}
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/assessment" element={<AssessmentSelectPage />} />
          <Route path="/assessment/:dimensionId" element={<AssessmentPage />} />
          <Route path="/cat" element={<CATAssessmentPage />} />
          <Route path="/cat/:dimensionId" element={<CATAssessmentPage />} />
          <Route path="/report" element={<ReportPage />} />
          <Route path="/dialogue" element={<SocraticDialoguePage />} />
          <Route path="/tracking" element={<TrackingPage />} />
          <Route path="/avg" element={<AVGPage />} />
          <Route path="/avg/intro" element={<AVGPreQuestionnaire />} />
          <Route path="/games" element={<GamesHubPage />} />
          <Route path="/games/stroop" element={<GameWrapper gameType="stroop" Component={StroopGame} />} />
          <Route path="/games/nback" element={<GameWrapper gameType="nback" Component={NBackGame} />} />
          <Route path="/games/gonogo" element={<GameWrapper gameType="gonogo" Component={GoNoGoGame} />} />
          <Route path="/games/ultimatum" element={<GameWrapper gameType="ultimatum" Component={UltimatumGame} />} />
          <Route path="/games/trust" element={<GameWrapper gameType="trust" Component={TrustGame} />} />
          <Route path="/games/publicgoods" element={<GameWrapper gameType="publicgoods" Component={PublicGoodsGame} />} />
          <Route path="/poster" element={<SharePosterPage />} />
          <Route path="/forge" element={<ForgePage />} />
          <Route path="/auth" element={<AuthPage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
    </AuthGuard>
  );
}

function App() {
  return (
    <BrowserRouter>
      <CursorGlow />
      <AnimatedRoutes />
    </BrowserRouter>
  );
}

export default App;
