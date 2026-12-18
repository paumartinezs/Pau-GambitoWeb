import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Compass,
  Flame,
  Puzzle,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import heroChessImg from '../assets/images/hero_chess_walnut_1797596518598.jpg';
import { useAuth } from '../context/AuthContext';
import { ACADEMY_LESSONS } from '../data/lessons';
import { OPENINGS_LIBRARY } from '../data/openings';
import { CHESS_BOTS } from '../data/bots';
import { TACTICAL_PUZZLES } from '../data/puzzles';
import { AnalyzedGameRecord } from '../types/chess';

export type AppRoute = 'home' | 'puzzles' | 'learn' | 'bots' | 'analysis';

interface HomeViewProps {
  onNavigate: (route: AppRoute, learnTab?: 'lessons' | 'openings') => void;
  onOpenSavedAnalysis: (game: AnalyzedGameRecord) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate, onOpenSavedAnalysis }) => {
  const { user, profile, analyzedGames, deleteAnalyzedGame, signInWithGoogle, signingIn } = useAuth();

  const stats = [
    { label: 'Elo de Puzles', value: profile.puzzleElo, sub: 'Clasificación táctica' },
    { label: 'Racha Actual', value: profile.puzzleStreak, sub: `Mejor: ${profile.bestPuzzleStreak}` },
    {
      label: 'Lecciones',
      value: `${profile.lessonsCompletedCount}/${ACADEMY_LESSONS.length}`,
      sub: 'Completadas',
    },
    {
      label: 'Aperturas',
      value: `${profile.openingsMasteredCount}/${OPENINGS_LIBRARY.length}`,
      sub: 'Dominadas',
    },
    {
      label: 'Bots Derrotados',
      value: `${profile.botsDefeatedCount}/${CHESS_BOTS.length}`,
      sub: 'Rivales de academia',
    },
  ];

  const modules = [
    {
      title: 'Puzles Tácticos',
      meta: `${TACTICAL_PUZZLES.length} desafíos · 620–1590 Elo`,
      desc: 'Entrena combinaciones reales de mate, horquillas, clavadas y sacrificios con respuesta automática.',
      action: 'Resolver puzles',
      icon: Puzzle,
      onClick: () => onNavigate('puzzles'),
    },
    {
      title: 'Lecciones por Nivel',
      meta: `${ACADEMY_LESSONS.length} lecciones · Principiante a Avanzado`,
      desc: 'Aprende paso a paso control del centro, enroque, ataques dobles, oposición y profilaxis.',
      action: 'Ir a lecciones',
      icon: BookOpen,
      onClick: () => onNavigate('learn', 'lessons'),
    },
    {
      title: 'Aperturas Gratis',
      meta: `${OPENINGS_LIBRARY.length} repertorios ECO · Modo práctica`,
      desc: 'Explora Italiana, Española, Siciliana Najdorf, Londres o Gambito de Rey jugada a jugada.',
      action: 'Explorar aperturas',
      icon: Compass,
      onClick: () => onNavigate('learn', 'openings'),
    },
    {
      title: 'Bots por Elo',
      meta: '6 personalidades · 450 a 2200 Elo',
      desc: 'Juega con Blancas o Negras contra rivales calibrados y analiza tus partidas al instante.',
      action: 'Desafiar a un bot',
      icon: Bot,
      onClick: () => onNavigate('bots'),
    },
    {
      title: 'Análisis con IA',
      meta: 'Evaluación jugada a jugada · Entrenador IA',
      desc: 'Pega un PGN, descubre tus jugadas brillantes o blunders y consulta al Gran Maestro en directo.',
      action: 'Analizar partida',
      icon: Sparkles,
      onClick: () => onNavigate('analysis'),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#D3CBB8] dark:border-[#33403A] bg-[#151C19]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between z-10 bg-[#151C19]">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#D9AE4E]">
                Academia de Ajedrez · 100% gratuita
              </p>
              <h1 className="mt-3 font-serif text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-[#F3EFE6]">
                Domina el tablero con cálculo, criterio y precisión
              </h1>
              <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#A7B3AC]">
                Resuelve táctica progresiva, practica aperturas clásicas sin muros de pago, desafía a
                nuestros seis bots calibrados por Elo y revisa cada jugada con un Gran Maestro IA.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('puzzles')}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-xl bg-[#D9AE4E] px-5 py-2.5 text-sm font-semibold text-[#0E1311] hover:brightness-105 transition whitespace-nowrap cursor-pointer"
              >
                <span>Comenzar entrenamiento táctico</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('analysis')}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-xl border border-[#33403A] bg-[#1E2723] px-5 py-2.5 text-sm font-medium text-[#F3EFE6] hover:border-[#D9AE4E] transition whitespace-nowrap cursor-pointer"
              >
                <span>Analizar un PGN</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[210px] lg:min-h-[320px] bg-[#1E2723]">
            <img
              src={heroChessImg}
              alt="Piezas de ajedrez artesanales de nogal y obsidiana sobre tablero de madera"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#151C19] via-[#151C19]/35 to-transparent pointer-events-none" />
          </div>
        </div>
      </section>

      {/* Progress Strip */}
      <section aria-label="Resumen de progreso">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#171D1A] dark:text-[#F3EFE6]">
            Tu progreso en la academia
          </h2>
          {!user && (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="min-h-[44px] rounded-xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] px-4 py-2 text-xs font-semibold text-[#171D1A] dark:text-[#F3EFE6] hover:border-[#D9AE4E] transition cursor-pointer"
            >
              {signingIn ? 'Conectando...' : 'Sincronizar progreso con Google'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {stats.map((st) => (
            <div
              key={st.label}
              className="rounded-2xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] p-4"
            >
              <p className="text-xs font-medium text-[#56615B] dark:text-[#A7B3AC]">{st.label}</p>
              <p className="mt-1.5 font-mono-chess text-2xl font-bold text-[#171D1A] dark:text-[#F3EFE6]">
                {st.value}
              </p>
              <p className="mt-1 text-xs text-[#56615B] dark:text-[#A7B3AC]">{st.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Access Modules */}
      <section aria-label="Módulos de entrenamiento">
        <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#171D1A] dark:text-[#F3EFE6] mb-3">
          Áreas de entrenamiento
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                type="button"
                onClick={mod.onClick}
                className="group text-left rounded-2xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] p-5 hover:border-[#D9AE4E] transition flex flex-col justify-between min-h-[168px] cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#56615B] dark:text-[#A7B3AC]">
                      {mod.meta}
                    </span>
                    <Icon className="w-5 h-5 text-[#D9AE4E] shrink-0" />
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-bold text-[#171D1A] dark:text-[#F3EFE6] group-hover:text-[#D9AE4E] transition-colors">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#56615B] dark:text-[#A7B3AC]">
                    {mod.desc}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-[#4FB279]">
                  <span>{mod.action}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Cloud Analyzed Games History */}
      <section aria-label="Historial de partidas analizadas">
        <div className="flex items-center justify-between gap-4 mb-3">
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#171D1A] dark:text-[#F3EFE6]">
              Partidas analizadas guardadas
            </h2>
            <p className="text-xs text-[#56615B] dark:text-[#A7B3AC] mt-0.5">
              {user
                ? 'Sincronizadas en tu cuenta privada de Firestore.'
                : 'Guardadas localmente en este dispositivo. Inicia sesión para respaldarlas en la nube.'}
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-[#56615B] dark:text-[#A7B3AC]">
            <Trophy className="w-4 h-4 text-[#D9AE4E]" />
            <span className="font-mono-chess">{profile.puzzlesSolvedCount} puzles resueltos</span>
            <span aria-hidden="true">·</span>
            <Flame className="w-4 h-4 text-[#EB7A34]" />
            <span className="font-mono-chess">Racha {profile.puzzleStreak}</span>
          </div>
        </div>

        {analyzedGames.length === 0 ? (
          <div className="rounded-2xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#171D1A] dark:text-[#F3EFE6]">
                Aún no has guardado ninguna partida analizada.
              </p>
              <p className="text-xs text-[#56615B] dark:text-[#A7B3AC] mt-1">
                Abre el módulo de Análisis con IA, revisa una partida y guárdala para consultarla aquí cuando quieras.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="min-h-[48px] rounded-xl bg-[#25302B] text-[#F3EFE6] px-4 py-2 text-xs font-semibold hover:bg-[#D9AE4E] hover:text-[#0E1311] transition whitespace-nowrap cursor-pointer"
            >
              Ir a Análisis con IA
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#D3CBB8] dark:divide-[#33403A] rounded-2xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] overflow-hidden">
            {analyzedGames.map((game) => (
              <div
                key={game.gameId}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#ECE6D8]/50 dark:hover:bg-[#25302B]/60 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#56615B] dark:text-[#A7B3AC]">
                    <span className="font-mono-chess font-semibold text-[#D9AE4E]">{game.result}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {game.whitePlayer} vs {game.blackPlayer}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-chess">
                      Precisión {game.whiteAccuracy}% / {game.blackAccuracy}%
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-[#171D1A] dark:text-[#F3EFE6] truncate">
                    {game.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenSavedAnalysis(game)}
                    className="min-h-[44px] rounded-xl bg-[#4FB279] px-4 py-2 text-xs font-semibold text-[#0E1311] hover:brightness-105 transition whitespace-nowrap cursor-pointer"
                  >
                    Abrir análisis
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteAnalyzedGame(game.gameId)}
                    aria-label={`Eliminar partida ${game.title}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#D3CBB8] dark:border-[#33403A] text-[#56615B] dark:text-[#A7B3AC] hover:text-[#E04F5F] hover:border-[#E04F5F] transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
