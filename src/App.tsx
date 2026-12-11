import {Component, type ErrorInfo, type ReactNode, useEffect, useState} from 'react';
import {BrowserRouter, Route, Routes, useLocation} from 'react-router-dom';
import {Footer} from './components/Footer';
import {Navbar} from './components/Navbar';
import {SearchModal} from './components/SearchModal';
import {SiteDataProvider} from './context/SiteDataContext';
import {AdminDashboardPage} from './pages/AdminDashboardPage';
import {AdminLoginPage} from './pages/AdminLoginPage';
import {ChapterPage} from './pages/ChapterPage';
import {ClassPage} from './pages/ClassPage';
import {ExercisePage} from './pages/ExercisePage';
import {HomePage} from './pages/HomePage';
import {LegalPage} from './pages/LegalPage';
import {SubjectPage} from './pages/SubjectPage';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{children: ReactNode}, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false, message: ''};

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {hasError: true, message: error.message || 'An unexpected error occurred.'};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-xs">
            <h1 className="font-display text-lg font-bold text-slate-900">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollToTop() {
  const {pathname} = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <ScrollToTop />
      <Navbar onOpenSearch={() => setSearchOpen(true)} />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage onOpenSearch={() => setSearchOpen(true)} />} />
          <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
          <Route path="/disclaimer" element={<LegalPage type="disclaimer" />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/:classSlug" element={<ClassPage />} />
          <Route path="/:classSlug/:subjectSlug" element={<SubjectPage />} />
          <Route path="/:classSlug/:subjectSlug/:chapterSlug" element={<ChapterPage />} />
          <Route
            path="/:classSlug/:subjectSlug/:chapterSlug/:exerciseSlug"
            element={<ExercisePage />}
          />
        </Routes>
      </div>
      <Footer />
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <SiteDataProvider>
          <AppShell />
        </SiteDataProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
