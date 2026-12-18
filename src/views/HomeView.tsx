import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Compass,
  Palette,
  Puzzle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import heroChessImg from '../assets/images/hero_chess_walnut_1797596518598.jpg';
import { BotAvatar } from '../components/BotAvatar';
import { useAuth } from '../context/AuthContext';
import { CHESS_BOTS } from '../data/bots';
import { ACADEMY_LESSONS } from '../data/lessons';
import { OPENINGS_LIBRARY } from '../data/openings';
import { TACTICAL_PUZZLES } from '../data/puzzles';
import { AnalyzedGameRecord } from '../types/chess';

export type AppRoute = 'home' | 'puzzles' | 'learn' | 'bots' | 'analysis' | 'appearance';

interface HomeViewProps {
  onNavigate: (route: AppRoute, learnTab?: 'lessons' | 'openings') => void;
  onOpenSavedAnalysis: (game: AnalyzedGameRecord) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate, onOpenSavedAnalysis }) => {
  const { user, profile, progressMap, analyzedGames, deleteAnalyzedGame, signInWithGoogle, signingIn } =
    useAuth();

  const stats = [
    { label: 'Elo de puzles', value: profile.puzzleElo, sub: 'Táctica' },
    { label: 'Racha actual', value: profile.puzzleStreak, sub: `Máxima: ${profile.bestPuzzleStreak}` },
    {
      label: 'Lecciones',
      value: `${profile.lessonsCompletedCount}/${ACADEMY_LESSONS.length}`,
      sub: 'Completadas',
    },
    {
      label: 'Aperturas',
      value: `${profile.openingsMasteredCount}/${OPENINGS_LIBRARY.length}`,
      sub: 'Practicadas',
    },
    {
      label: 'Bots derrotados',
      value: `${profile.botsDefeatedCount}/${CHESS_BOTS.length}`,
      sub: '450 – 2200 Elo',
    },
  ];

  const primaryActions = [
    {
      title: 'Jugar contra bots',
      meta: '6 rivales · 450 a 2200 Elo',
      desc: 'Elige rival, color, barra de evaluación, asistencia, premove y flechas de amenaza.',
      action: 'Configurar partida',
      icon: Bot,
      onClick: () => onNavigate('bots'),
    },
    {
      title: 'Puzles tácticos',
      meta: `${TACTICAL_PUZZLES.length} ejercicios · 620–1590 Elo`,
      desc: 'Mates clásicos, clavadas, horquillas y sacrificios con respuesta automática del rival.',
      action: 'Abrir puzles',
      icon: Puzzle,
      onClick: () => onNavigate('puzzles'),
    },
    {
      title: 'Lecciones por nivel',
      meta: `${ACADEMY_LESSONS.length} unidades · Principiante a Avanzado`,
      desc: 'Control del centro, seguridad del rey, táctica básica y finales clave sobre el tablero.',
      action: 'Ver lecciones',
      icon: BookOpen,
      onClick: () => onNavigate('learn', 'lessons'),
    },
    {
      title: 'Aperturas clásicas',
      meta: `${OPENINGS_LIBRARY.length} repertorios ECO`,
      desc: 'Italiana, Española, Siciliana Najdorf, Londres, India de Rey y modo práctica sin coste.',
      action: 'Explorar aperturas',
      icon: Compass,
      onClick: () => onNavigate('learn', 'openings'),
    },
    {
      title: 'Análisis de partidas',
      meta: 'PGN · Evaluación y entrenador',
      desc: 'Clasifica cada jugada con escala de colores y consulta ideas sobre la posición actual.',
      action: 'Analizar PGN',
      icon: Sparkles,
      onClick: () => onNavigate('analysis'),
    },
    {
      title: 'Apariencia y tablero',
      meta: '6 temas · 3 estilos de piezas',
      desc: 'Personaliza colores del tablero, silueta de piezas, coordenadas y animaciones.',
      action: 'Ajustar diseño',
      icon: Palette,
      onClick: () => onNavigate('appearance'),
    },
  ];

  return (
    <div className="space-y-7 animate-view-enter">
      {/* Cabecera principal compacta y funcional */}
      <section className="rounded-lg border border-[#3D3B37] bg-[#21201D] overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#A3A199]">
                Gambito · Club y academia gratuita en español
              </p>
              <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold leading-tight text-[#F1F0EC]">
                Entrena táctica, aperturas y partidas contra bots
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#B9B7AF]">
                Todo el contenido permanece abierto y guarda tu progreso localmente en el navegador,
                con opción de sincronizar mediante Google.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('bots')}
                className="g-btn-press inline-flex items-center justify-center gap-2 min-h-[46px] rounded-md bg-[#81B64C] hover:bg-[#95BB4A] px-5 text-sm font-semibold text-white whitespace-nowrap cursor-pointer"
              >
                <span>Jugar contra un bot</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('puzzles')}
                className="g-btn-press inline-flex items-center justify-center gap-2 min-h-[46px] rounded-md border border-[#474540] bg-[#2B2926] hover:bg-[#35332F] px-5 text-sm font-medium text-[#F1F0EC] whitespace-nowrap cursor-pointer"
              >
                <span>Resolver puzles</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('appearance')}
                className="g-btn-press inline-flex items-center justify-center gap-2 min-h-[46px] rounded-md px-3 text-xs font-medium text-[#B9B7AF] hover:text-[#F1F0EC] whitespace-nowrap cursor-pointer"
              >
                <span>Personalizar tablero</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 relative min-h-[180px] lg:min-h-full bg-[#2B2926]">
            <img
              src={heroChessImg}
              alt="Tablero y piezas clásicas de ajedrez"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#21201D] via-[#21201D]/25 to-transparent pointer-events-none" />
          </div>
        </div>
      </section>

      {/* Panel compacto de progreso */}
      <section aria-label="Panel de progreso" className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
            Progreso registrado
          </h2>
          {!user && (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="g-btn-press text-xs font-medium text-[#4A90E2] hover:underline cursor-pointer"
            >
              {signingIn ? 'Conectando...' : 'Sincronizar con Google'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border border-[#D3CFC5] dark:border-[#3D3B37] rounded-lg bg-white dark:bg-[#262522] divide-y sm:divide-y-0 sm:divide-x divide-[#D3CFC5] dark:divide-[#3D3B37] overflow-hidden">
          {stats.map((st, idx) => (
            <div
              key={st.label}
              style={{ animationDelay: `${idx * 35}ms` }}
              className="animate-stagger-item px-4 py-3.5"
            >
              <p className="text-[11px] font-medium text-[#5C5A54] dark:text-[#A3A199]">
                {st.label}
              </p>
              <p className="mt-1 font-mono-chess text-xl font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                {st.value}
              </p>
              <p className="text-[11px] text-[#5C5A54] dark:text-[#A3A199]">{st.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Dos columnas funcionales: Áreas de práctica y Vista rápida de bots */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section aria-label="Módulos de entrenamiento" className="lg:col-span-8 space-y-2.5">
          <h2 className="text-sm font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
            Áreas de práctica
          </h2>
          <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] divide-y divide-[#D3CFC5] dark:divide-[#3D3B37] overflow-hidden">
            {primaryActions.map((mod, idx) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.title}
                  type="button"
                  onClick={mod.onClick}
                  style={{ animationDelay: `${idx * 35}ms` }}
                  className="animate-stagger-item group w-full text-left px-4 py-3.5 hover:bg-[#F7F6F2] dark:hover:bg-[#302E2B] transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-9 h-9 rounded-md bg-[#E7E4DC] dark:bg-[#302E2B] group-hover:bg-[#81B64C]/18 flex items-center justify-center shrink-0 transition-colors">
                      <Icon className="w-4 h-4 text-[#1F1E1B] dark:text-[#F1F0EC] group-hover:text-[#81B64C] transition-colors" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h3 className="text-sm font-semibold text-[#1F1E1B] dark:text-[#F1F0EC]">
                          {mod.title}
                        </h3>
                        <span className="text-xs text-[#5C5A54] dark:text-[#A3A199]">
                          {mod.meta}
                        </span>
                      </div>
                      <p className="text-xs text-[#5C5A54] dark:text-[#A3A199] mt-0.5 leading-relaxed">
                        {mod.desc}
                      </p>
                    </div>
                  </div>

                  <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-[#81B64C] shrink-0 whitespace-nowrap">
                    {mod.action}
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Acceso rápido a los 6 bots */}
        <section aria-label="Rivales disponibles" className="lg:col-span-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
              Bots disponibles
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('bots')}
              className="text-xs font-medium text-[#81B64C] hover:underline cursor-pointer"
            >
              Ver todos
            </button>
          </div>
          <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] divide-y divide-[#D3CFC5] dark:divide-[#3D3B37] overflow-hidden">
            {CHESS_BOTS.map((bot, idx) => {
              const defeated = progressMap[bot.id]?.status === 'defeated';
              return (
                <button
                  key={bot.id}
                  type="button"
                  onClick={() => onNavigate('bots')}
                  style={{ animationDelay: `${idx * 35}ms` }}
                  className="animate-stagger-item w-full px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F7F6F2] dark:hover:bg-[#302E2B] transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <BotAvatar bot={bot} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] truncate">
                        {bot.name}
                      </p>
                      <p className="text-[11px] text-[#5C5A54] dark:text-[#A3A199] truncate">
                        {bot.title}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {defeated && (
                      <span className="text-[10px] font-semibold text-[#81B64C]">Vencido</span>
                    )}
                    <span className="font-mono-chess text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC]">
                      {bot.elo}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Historial de partidas analizadas */}
      <section aria-label="Historial de partidas analizadas" className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
            Partidas analizadas
          </h2>
          <p className="text-xs text-[#5C5A54] dark:text-[#A3A199]">
            {user ? 'Sincronizadas en la nube' : 'Guardadas en este dispositivo'}
          </p>
        </div>

        {analyzedGames.length === 0 ? (
          <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#5C5A54] dark:text-[#A3A199]">
              Aún no hay partidas guardadas. Envía una partida contra bot o pega un PGN en Análisis para revisarla.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="g-btn-press min-h-[40px] rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F7F6F2] dark:bg-[#302E2B] px-3.5 text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] whitespace-nowrap cursor-pointer"
            >
              Ir a Análisis
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#D3CFC5] dark:divide-[#3D3B37] rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] overflow-hidden">
            {analyzedGames.map((game) => (
              <div
                key={game.gameId}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F7F6F2] dark:hover:bg-[#302E2B] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#5C5A54] dark:text-[#A3A199]">
                    <span className="font-mono-chess font-semibold text-[#81B64C]">{game.result}</span>{' '}
                    · {game.whitePlayer} vs {game.blackPlayer} ·{' '}
                    <span className="font-mono-chess">
                      {game.whiteAccuracy}% / {game.blackAccuracy}%
                    </span>
                  </p>
                  <h3 className="text-sm font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] truncate">
                    {game.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenSavedAnalysis(game)}
                    className="g-btn-press min-h-[40px] rounded-md bg-[#81B64C] hover:bg-[#95BB4A] px-3.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                  >
                    Abrir
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteAnalyzedGame(game.gameId)}
                    aria-label={`Eliminar partida ${game.title}`}
                    className="g-btn-press min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] text-[#5C5A54] dark:text-[#A3A199] hover:text-[#FA412D] hover:border-[#FA412D] cursor-pointer"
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
