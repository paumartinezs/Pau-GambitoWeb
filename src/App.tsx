import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  Home,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Puzzle,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AnalyzedGameRecord } from './types/chess';
import { isSoundMuted, setSoundMuted } from './utils/sound';
import { AnalysisView } from './views/AnalysisView';
import { BotsView } from './views/BotsView';
import { AppRoute, HomeView } from './views/HomeView';
import { LearnView } from './views/LearnView';
import { PuzzlesView } from './views/PuzzlesView';

type ThemeMode = 'dark' | 'light' | 'system';

const ROUTE_HASHES: Record<AppRoute, string> = {
  home: '#/',
  puzzles: '#/puzles',
  learn: '#/aprender',
  bots: '#/bots',
  analysis: '#/analisis',
};

function parseHashToRoute(): AppRoute {
  const h = window.location.hash.toLowerCase();
  if (h.startsWith('#/puzles')) return 'puzzles';
  if (h.startsWith('#/aprender')) return 'learn';
  if (h.startsWith('#/bots')) return 'bots';
  if (h.startsWith('#/analisis')) return 'analysis';
  return 'home';
}

const NAV_ITEMS: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'puzzles', label: 'Puzles', icon: Puzzle },
  { id: 'learn', label: 'Aprender', icon: BookOpen },
  { id: 'bots', label: 'Bots', icon: Bot },
  { id: 'analysis', label: 'Análisis', icon: Sparkles },
];

const GambitoShell: React.FC = () => {
  const { user, profile, authError, signingIn, signInWithGoogle, logout } = useAuth();

  const [route, setRoute] = useState<AppRoute>(() => parseHashToRoute());
  const [learnInitialTab, setLearnInitialTab] = useState<'lessons' | 'openings'>('lessons');
  const [externalPgn, setExternalPgn] = useState<string | null>(null);
  const [externalSavedGame, setExternalSavedGame] = useState<AnalyzedGameRecord | null>(null);

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('gambito_theme');
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    return 'dark';
  });
  const [muted, setMuted] = useState(() => isSoundMuted());

  useEffect(() => {
    const applyTheme = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = themeMode === 'dark' || (themeMode === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', shouldBeDark);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', shouldBeDark ? '#0E1311' : '#F7F4EC');
      }
    };
    applyTheme();
    localStorage.setItem('gambito_theme', themeMode);

    if (themeMode === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', applyTheme);
      return () => mq.removeEventListener('change', applyTheme);
    }
  }, [themeMode]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashToRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, learnTab?: 'lessons' | 'openings') => {
    if (learnTab) setLearnInitialTab(learnTab);
    window.location.hash = ROUTE_HASHES[nextRoute];
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAnalyzeBotPgn = (pgn: string) => {
    setExternalSavedGame(null);
    setExternalPgn(pgn);
    navigate('analysis');
  };

  const handleOpenSavedAnalysis = (game: AnalyzedGameRecord) => {
    setExternalPgn(null);
    setExternalSavedGame(game);
    navigate('analysis');
  };

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const cycleTheme = () => {
    setThemeMode((prev) => (prev === 'dark' ? 'light' : prev === 'light' ? 'system' : 'dark'));
  };

  const themeLabel = themeMode === 'dark' ? 'Oscuro' : themeMode === 'light' ? 'Claro' : 'Sistema';

  return (
    <div className="min-h-screen bg-[#F7F4EC] text-[#171D1A] dark:bg-[#0E1311] dark:text-[#F3EFE6] flex flex-col md:flex-row">
      {/* Desktop Navigation Rail */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#151C19] z-30">
        <div className="p-6 pb-4">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              navigate('home');
            }}
            className="font-serif text-2xl font-bold tracking-tight text-[#171D1A] dark:text-[#F3EFE6] block"
          >
            Gambito
          </a>
          <p className="text-xs text-[#56615B] dark:text-[#A7B3AC] mt-0.5">
            Academia de Ajedrez
          </p>
        </div>

        <nav className="flex-1 px-3 space-y-1" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#D9AE4E]/15 text-[#171D1A] dark:text-[#F3EFE6] font-semibold'
                    : 'text-[#56615B] dark:text-[#A7B3AC] hover:bg-[#ECE6D8] dark:hover:bg-[#1E2723] hover:text-[#171D1A] dark:hover:text-[#F3EFE6]'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-[#D9AE4E]' : ''}`} />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#D3CBB8] dark:border-[#33403A] space-y-3">
          <PWAInstallButton />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={cycleTheme}
              title={`Tema: ${themeLabel}`}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[#D3CBB8] dark:border-[#33403A] px-2.5 text-xs font-medium text-[#56615B] dark:text-[#A7B3AC] hover:text-[#171D1A] dark:hover:text-[#F3EFE6] cursor-pointer"
            >
              {themeMode === 'dark' ? (
                <Moon className="w-4 h-4 text-[#D9AE4E]" />
              ) : themeMode === 'light' ? (
                <Sun className="w-4 h-4 text-[#D9AE4E]" />
              ) : (
                <Monitor className="w-4 h-4 text-[#D9AE4E]" />
              )}
              <span>{themeLabel}</span>
            </button>

            <button
              type="button"
              onClick={toggleSound}
              title={muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-[#D3CBB8] dark:border-[#33403A] px-2.5 text-xs font-medium text-[#56615B] dark:text-[#A7B3AC] hover:text-[#171D1A] dark:hover:text-[#F3EFE6] cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#4FB279]" />
              )}
              <span>{muted ? 'Mudo' : 'Audio'}</span>
            </button>
          </div>

          {user ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2.5 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#D9AE4E] text-[#0E1311] font-bold text-xs flex items-center justify-center shrink-0">
                    {profile.displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{profile.displayName}</p>
                  <p className="font-mono-chess text-[11px] text-[#D9AE4E]">
                    {profile.puzzleElo} Elo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                aria-label="Cerrar sesión"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#56615B] dark:text-[#A7B3AC] hover:text-[#E04F5F] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-[#25302B] text-[#F3EFE6] px-3 text-xs font-semibold hover:bg-[#D9AE4E] hover:text-[#0E1311] transition cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{signingIn ? 'Conectando...' : 'Entrar con Google'}</span>
            </button>
          )}
          {authError && <p className="text-[11px] text-[#E04F5F]">{authError}</p>}
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="md:hidden sticky top-0 z-30 pt-safe border-b border-[#D3CBB8] dark:border-[#33403A] bg-white/95 dark:bg-[#151C19]/95 backdrop-blur-md px-4 h-14 flex items-center justify-between gap-3">
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            navigate('home');
          }}
          className="font-serif text-xl font-bold text-[#171D1A] dark:text-[#F3EFE6] whitespace-nowrap"
        >
          Gambito
        </a>

        <div className="flex items-center gap-1.5">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={cycleTheme}
            aria-label={`Cambiar tema (${themeLabel})`}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#56615B] dark:text-[#A7B3AC] cursor-pointer"
          >
            {themeMode === 'dark' ? (
              <Moon className="w-4 h-4 text-[#D9AE4E]" />
            ) : themeMode === 'light' ? (
              <Sun className="w-4 h-4 text-[#D9AE4E]" />
            ) : (
              <Monitor className="w-4 h-4 text-[#D9AE4E]" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-label={muted ? 'Activar sonido' : 'Silenciar'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#56615B] dark:text-[#A7B3AC] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#4FB279]" />}
          </button>
          {user ? (
            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Cerrar sesión"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#D9AE4E] text-[#0E1311] font-bold text-xs flex items-center justify-center">
                  {profile.displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              aria-label="Iniciar sesión con Google"
              className="min-h-[44px] px-3 rounded-xl bg-[#D9AE4E] text-xs font-semibold text-[#0E1311] whitespace-nowrap cursor-pointer"
            >
              Entrar
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {route === 'home' && (
            <HomeView
              onNavigate={navigate}
              onOpenSavedAnalysis={handleOpenSavedAnalysis}
            />
          )}
          {route === 'puzzles' && <PuzzlesView />}
          {route === 'learn' && <LearnView initialTab={learnInitialTab} />}
          {route === 'bots' && <BotsView onAnalyzePgn={handleAnalyzeBotPgn} />}
          {route === 'analysis' && (
            <AnalysisView
              externalPgn={externalPgn}
              externalSavedGame={externalSavedGame}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navegación inferior"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#D3CBB8] dark:border-[#33403A] bg-white/95 dark:bg-[#151C19]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`min-h-[54px] flex flex-col items-center justify-center gap-0.5 px-1 transition cursor-pointer ${
                  active
                    ? 'text-[#D9AE4E]'
                    : 'text-[#56615B] dark:text-[#A7B3AC]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <GambitoShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
