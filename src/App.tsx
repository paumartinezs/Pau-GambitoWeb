import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  Home,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Puzzle,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { AppearanceProvider } from './context/AppearanceContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AnalyzedGameRecord } from './types/chess';
import { isSoundMuted, setSoundMuted } from './utils/sound';
import { AnalysisView } from './views/AnalysisView';
import { AppearanceView } from './views/AppearanceView';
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
  appearance: '#/apariencia',
};

function parseHashToRoute(): AppRoute {
  const h = window.location.hash.toLowerCase();
  if (h.startsWith('#/puzles')) return 'puzzles';
  if (h.startsWith('#/aprender')) return 'learn';
  if (h.startsWith('#/bots')) return 'bots';
  if (h.startsWith('#/analisis')) return 'analysis';
  if (h.startsWith('#/apariencia')) return 'appearance';
  return 'home';
}

const SIDEBAR_NAV: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'bots', label: 'Bots', icon: Bot },
  { id: 'puzzles', label: 'Puzles', icon: Puzzle },
  { id: 'learn', label: 'Aprender', icon: BookOpen },
  { id: 'analysis', label: 'Análisis', icon: Sparkles },
  { id: 'appearance', label: 'Apariencia', icon: Palette },
];

const MOBILE_NAV = SIDEBAR_NAV.filter((item) => item.id !== 'appearance');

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
        metaTheme.setAttribute('content', shouldBeDark ? '#161512' : '#F1EFEA');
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
    <div className="min-h-screen bg-[#F1EFEA] text-[#1F1E1B] dark:bg-[#161512] dark:text-[#F1F0EC] flex flex-col md:flex-row">
      {/* Barra lateral fija en escritorio */}
      <aside className="hidden md:flex md:w-56 md:flex-col md:fixed md:inset-y-0 border-r border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#21201D] z-30">
        <div className="px-5 pt-5 pb-4">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              navigate('home');
            }}
            className="font-serif text-xl font-bold tracking-tight text-[#1F1E1B] dark:text-[#F1F0EC] block whitespace-nowrap"
          >
            Gambito
          </a>
        </div>

        <nav className="flex-1 px-2.5 space-y-0.5" aria-label="Navegación principal">
          {SIDEBAR_NAV.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#81B64C]/16 text-[#1F1E1B] dark:text-[#F1F0EC] font-semibold'
                    : 'text-[#5C5A54] dark:text-[#A3A199] hover:bg-[#E7E4DC] dark:hover:bg-[#302E2B] hover:text-[#1F1E1B] dark:hover:text-[#F1F0EC]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#81B64C]' : ''}`} />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#D3CFC5] dark:border-[#3D3B37] space-y-2.5">
          <PWAInstallButton />

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`Cambiar tema (${themeLabel})`}
              title={`Tema: ${themeLabel}`}
              className="min-h-[40px] flex items-center justify-center gap-1.5 rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] px-2 text-xs font-medium text-[#5C5A54] dark:text-[#A3A199] hover:text-[#1F1E1B] dark:hover:text-[#F1F0EC] cursor-pointer"
            >
              {themeMode === 'dark' ? (
                <Moon className="w-3.5 h-3.5 text-[#81B64C]" />
              ) : themeMode === 'light' ? (
                <Sun className="w-3.5 h-3.5 text-[#81B64C]" />
              ) : (
                <Monitor className="w-3.5 h-3.5 text-[#81B64C]" />
              )}
              <span>{themeLabel}</span>
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
              title={muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="min-h-[40px] flex items-center justify-center gap-1.5 rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] px-2 text-xs font-medium text-[#5C5A54] dark:text-[#A3A199] hover:text-[#1F1E1B] dark:hover:text-[#F1F0EC] cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#81B64C]" />
              )}
              <span>{muted ? 'Mudo' : 'Audio'}</span>
            </button>
          </div>

          {user ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#81B64C] text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {profile.displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{profile.displayName}</p>
                  <p className="font-mono-chess text-[11px] text-[#81B64C]">
                    {profile.puzzleElo} Elo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                aria-label="Cerrar sesión"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-md text-[#5C5A54] dark:text-[#A3A199] hover:text-[#FA412D] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="g-btn-press w-full min-h-[42px] flex items-center justify-center gap-2 rounded-md bg-[#302E2B] hover:bg-[#81B64C] text-[#F1F0EC] hover:text-white px-3 text-xs font-semibold cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{signingIn ? 'Conectando...' : 'Entrar con Google'}</span>
            </button>
          )}
          {authError && <p className="text-[11px] text-[#FA412D]">{authError}</p>}
        </div>
      </aside>

      {/* Cabecera compacta móvil */}
      <header className="md:hidden sticky top-0 z-30 pt-safe border-b border-[#D3CFC5] dark:border-[#3D3B37] bg-white/95 dark:bg-[#21201D]/95 backdrop-blur-md px-3.5 h-13 flex items-center justify-between gap-2">
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            navigate('home');
          }}
          className="font-serif text-lg font-bold text-[#1F1E1B] dark:text-[#F1F0EC] whitespace-nowrap"
        >
          Gambito
        </a>

        <div className="flex items-center gap-1">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => navigate('appearance')}
            aria-label="Abrir Apariencia"
            className={`min-h-[42px] min-w-[42px] flex items-center justify-center rounded-md cursor-pointer ${
              route === 'appearance'
                ? 'text-[#81B64C] bg-[#81B64C]/12'
                : 'text-[#5C5A54] dark:text-[#A3A199]'
            }`}
          >
            <Palette className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-label={muted ? 'Activar sonido' : 'Silenciar'}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-md text-[#5C5A54] dark:text-[#A3A199] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#81B64C]" />}
          </button>
          {user ? (
            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Cerrar sesión"
              className="min-h-[42px] min-w-[42px] flex items-center justify-center cursor-pointer"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#81B64C] text-white font-bold text-xs flex items-center justify-center">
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
              className="min-h-[38px] px-3 rounded-md bg-[#81B64C] text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              Entrar
            </button>
          )}
        </div>
      </header>

      {/* Contenido principal con transición suave de vista */}
      <main className="flex-1 md:pl-56 pb-20 md:pb-10">
        <div key={route} className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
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
          {route === 'appearance' && (
            <AppearanceView
              themeMode={themeMode}
              onChangeThemeMode={setThemeMode}
              muted={muted}
              onToggleSound={toggleSound}
            />
          )}
        </div>
      </main>

      {/* Barra inferior móvil (respetando safe-area-inset) */}
      <nav
        aria-label="Navegación inferior"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#D3CFC5] dark:border-[#3D3B37] bg-white/95 dark:bg-[#21201D]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`min-h-[52px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                  active ? 'text-[#81B64C]' : 'text-[#5C5A54] dark:text-[#A3A199]'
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
      <AppearanceProvider>
        <AuthProvider>
          <GambitoShell />
        </AuthProvider>
      </AppearanceProvider>
    </ErrorBoundary>
  );
}
