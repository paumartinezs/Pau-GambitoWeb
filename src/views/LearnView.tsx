import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  HelpCircle,
  Play,
  RotateCcw,
  Search,
} from 'lucide-react';
import { ChessBoard } from '../components/ChessBoard';
import { useAuth } from '../context/AuthContext';
import { ACADEMY_LESSONS } from '../data/lessons';
import { OPENINGS_LIBRARY } from '../data/openings';
import { INITIAL_FEN, makeMoveUci, parseFen } from '../engine/chessEngine';
import { Move, Opening, Square } from '../types/chess';
import { playChessSound } from '../utils/sound';

interface LearnViewProps {
  initialTab?: 'lessons' | 'openings';
}

const LEVELS: ('Principiante' | 'Intermedio' | 'Avanzado')[] = [
  'Principiante',
  'Intermedio',
  'Avanzado',
];

const OPENING_CATEGORIES: ('Todas' | Opening['category'])[] = [
  'Todas',
  'Abiertas',
  'Semiabiertas',
  'Cerradas',
  'Indias y Flanco',
  'Gambitos',
];

export const LearnView: React.FC<LearnViewProps> = ({ initialTab = 'lessons' }) => {
  const [subTab, setSubTab] = useState<'lessons' | 'openings'>(initialTab);
  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D3CFC5] dark:border-[#3D3B37] pb-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
            Aprender Ajedrez
          </h1>
          <p className="text-sm text-[#5C5A54] dark:text-[#A3A199] mt-1">
            Lecciones guiadas por nivel y repertorio gratuito de aperturas clásicas.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-1 self-start">
          <button
            type="button"
            onClick={() => setSubTab('lessons')}
            className={`min-h-[42px] px-4 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
              subTab === 'lessons'
                ? 'bg-[#81B64C] text-[#0E1311]'
                : 'text-[#5C5A54] dark:text-[#A3A199] hover:text-[#1F1E1B] dark:hover:text-[#F1F0EC]'
            }`}
          >
            Lecciones interactivas
          </button>
          <button
            type="button"
            onClick={() => setSubTab('openings')}
            className={`min-h-[42px] px-4 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
              subTab === 'openings'
                ? 'bg-[#81B64C] text-[#0E1311]'
                : 'text-[#5C5A54] dark:text-[#A3A199] hover:text-[#1F1E1B] dark:hover:text-[#F1F0EC]'
            }`}
          >
            Aperturas gratis
          </button>
        </div>
      </div>

      {subTab === 'lessons' ? <LessonsSubModule /> : <OpeningsSubModule />}
    </div>
  );
};

const LessonsSubModule: React.FC = () => {
  const { progressMap, recordProgress } = useAuth();
  const [selectedLessonId, setSelectedLessonId] = useState(ACADEMY_LESSONS[0].id);
  const lesson = useMemo(
    () => ACADEMY_LESSONS.find((l) => l.id === selectedLessonId) || ACADEMY_LESSONS[0],
    [selectedLessonId],
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [fen, setFen] = useState(lesson.steps[0].fen);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [stepStatus, setStepStatus] = useState<'active' | 'wrong' | 'step_done' | 'lesson_done'>('active');
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setStepIndex(0);
    setFen(lesson.steps[0].fen);
    setLastMove(null);
    setStepStatus('active');
    setShowHint(false);
  }, [lesson]);

  const currentStep = lesson.steps[stepIndex];
  const progressPct = Math.round(
    ((stepStatus === 'lesson_done' ? lesson.steps.length : stepIndex) / lesson.steps.length) * 100,
  );

  const handleMove = (move: Move) => {
    if (stepStatus !== 'active' && stepStatus !== 'wrong') return;
    if (currentStep.expectedUci.includes(move.uci)) {
      const applied = makeMoveUci(fen, move.uci);
      if (applied) {
        setFen(applied.fen);
        setLastMove({ from: move.from, to: move.to });
      }
      setShowHint(false);
      if (stepIndex === lesson.steps.length - 1) {
        playChessSound('success');
        setStepStatus('lesson_done');
        void recordProgress(lesson.id, 'lesson', 'completed');
      } else {
        playChessSound('move');
        setStepStatus('step_done');
      }
    } else {
      playChessSound('error');
      setStepStatus('wrong');
    }
  };

  const handleNextStep = () => {
    const nextIdx = stepIndex + 1;
    if (nextIdx < lesson.steps.length) {
      setStepIndex(nextIdx);
      setFen(lesson.steps[nextIdx].fen);
      setLastMove(null);
      setStepStatus('active');
      setShowHint(false);
    }
  };

  const handleRestartLesson = () => {
    setStepIndex(0);
    setFen(lesson.steps[0].fen);
    setLastMove(null);
    setStepStatus('active');
    setShowHint(false);
  };

  const hintArrow = showHint
    ? {
        from: currentStep.expectedUci[0].slice(0, 2),
        to: currentStep.expectedUci[0].slice(2, 4),
        color: '#81B64C',
      }
    : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Lesson Catalog */}
      <div className="lg:col-span-4 space-y-4">
        {LEVELS.map((lvl) => {
          const items = ACADEMY_LESSONS.filter((l) => l.level === lvl);
          return (
            <div
              key={lvl}
              className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">{lvl}</h2>
                <span className="font-mono-chess text-xs text-[#5C5A54] dark:text-[#A3A199]">
                  {items[0]?.eloRange}
                </span>
              </div>
              <div className="space-y-1.5">
                {items.map((item) => {
                  const active = item.id === lesson.id;
                  const done = progressMap[item.id]?.status === 'completed';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedLessonId(item.id)}
                      className={`w-full min-h-[48px] rounded-xl px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                        active
                          ? 'bg-[#81B64C]/15 text-[#1F1E1B] dark:text-[#F1F0EC] ring-1 ring-[#81B64C]'
                          : 'hover:bg-[#ECE6D8] dark:hover:bg-[#302E2B] text-[#5C5A54] dark:text-[#A3A199]'
                      }`}
                    >
                      <span className="text-sm font-medium">{item.title}</span>
                      {done && <CheckCircle2 className="w-4 h-4 text-[#81B64C] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Lesson Board */}
      <div className="lg:col-span-8 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 max-w-[520px] w-full">
          <ChessBoard
            fen={fen}
            orientation={parseFen(currentStep.fen).turn}
            interactive={stepStatus === 'active' || stepStatus === 'wrong'}
            allowedColor={parseFen(currentStep.fen).turn}
            lastMove={lastMove}
            hintArrow={hintArrow}
            highlightSquares={stepStatus === 'active' ? currentStep.highlightSquares : []}
            onMove={handleMove}
          />
        </div>

        <div className="xl:col-span-5 rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-5 space-y-4">
          <div>
            <p className="text-xs font-medium text-[#81B64C]">
              {lesson.level} · {lesson.eloRange}
            </p>
            <h3 className="mt-1 font-serif text-xl font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
              {lesson.title}
            </h3>
            <p className="mt-1 text-xs text-[#5C5A54] dark:text-[#A3A199] leading-relaxed">
              {lesson.description}
            </p>
          </div>

          {/* Progress bar */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-[#5C5A54] dark:text-[#A3A199]">
                Paso {stepIndex + 1} de {lesson.steps.length}
              </span>
              <span className="font-mono-chess font-semibold text-[#81B64C]">{progressPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#ECE6D8] dark:bg-[#302E2B] overflow-hidden">
              <div
                className="h-full bg-[#81B64C] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#F1EFEA] dark:bg-[#21201D] border border-[#D3CFC5] dark:border-[#3D3B37] p-4">
            <p className="text-sm font-medium text-[#1F1E1B] dark:text-[#F1F0EC] leading-relaxed">
              {currentStep.instruction}
            </p>
          </div>

          {stepStatus === 'wrong' && (
            <p className="text-xs font-medium text-[#E04F5F]">
              Esa jugada no cumple el objetivo de este paso. Intenta otra o pide una pista.
            </p>
          )}

          {showHint && stepStatus !== 'step_done' && stepStatus !== 'lesson_done' && (
            <div className="rounded-xl border border-[#81B64C]/40 bg-[#81B64C]/10 p-3 text-xs text-[#1F1E1B] dark:text-[#F1F0EC]">
              {currentStep.hint}
            </div>
          )}

          {(stepStatus === 'step_done' || stepStatus === 'lesson_done') && (
            <div className="rounded-xl border border-[#81B64C]/40 bg-[#81B64C]/10 p-3.5 text-sm text-[#1F1E1B] dark:text-[#F1F0EC]">
              <p className="font-semibold text-[#81B64C] text-xs mb-1">
                {stepStatus === 'lesson_done' ? '¡Lección completada!' : '¡Correcto!'}
              </p>
              <p className="text-xs leading-relaxed">{currentStep.successFeedback}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {stepStatus === 'step_done' ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="flex-1 min-h-[48px] rounded-xl bg-[#81B64C] px-4 text-sm font-semibold text-[#0E1311] hover:brightness-105 transition cursor-pointer"
              >
                Siguiente paso
              </button>
            ) : stepStatus === 'lesson_done' ? (
              <button
                type="button"
                onClick={handleRestartLesson}
                className="flex-1 min-h-[48px] rounded-xl bg-[#81B64C] px-4 text-sm font-semibold text-[#0E1311] hover:brightness-105 transition cursor-pointer"
              >
                Repetir lección
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="flex-1 min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] px-4 text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] hover:border-[#81B64C] transition cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-[#81B64C]" />
                <span>Pista</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRestartLesson}
              aria-label="Reiniciar lección"
              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] text-[#5C5A54] dark:text-[#A3A199] hover:text-[#1F1E1B] dark:hover:text-[#F1F0EC] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const OpeningsSubModule: React.FC = () => {
  const { progressMap, recordProgress } = useAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'Todas' | Opening['category']>('Todas');
  const [selectedId, setSelectedId] = useState(OPENINGS_LIBRARY[0].id);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return OPENINGS_LIBRARY.filter((op) => {
      const matchCat = category === 'Todas' || op.category === category;
      const matchQuery =
        !q || op.name.toLowerCase().includes(q) || op.eco.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [category, search]);

  const opening = useMemo(
    () => OPENINGS_LIBRARY.find((o) => o.id === selectedId) || OPENINGS_LIBRARY[0],
    [selectedId],
  );

  // Playback / Practice state
  const [ply, setPly] = useState(0);
  const [practiceMode, setPracticeMode] = useState(false);
  const [practiceError, setPracticeError] = useState(false);
  const [practiceDone, setPracticeDone] = useState(false);

  const timelineFens = useMemo(() => {
    const fens = [INITIAL_FEN];
    let current = INITIAL_FEN;
    for (const m of opening.moves) {
      const res = makeMoveUci(current, m.uci);
      if (res) {
        current = res.fen;
        fens.push(current);
      }
    }
    return fens;
  }, [opening]);

  useEffect(() => {
    setPly(0);
    setPracticeMode(false);
    setPracticeError(false);
    setPracticeDone(false);
  }, [opening.id]);

  // If in practice mode and it's opponent's turn, auto-play opponent book move
  useEffect(() => {
    if (!practiceMode || practiceDone) return;
    if (ply >= opening.moves.length) {
      setPracticeDone(true);
      playChessSound('success');
      void recordProgress(opening.id, 'opening', 'completed');
      return;
    }
    const turn = parseFen(timelineFens[ply]).turn;
    if (turn !== opening.playerColor) {
      const timer = window.setTimeout(() => {
        playChessSound('move');
        setPly((p) => p + 1);
      }, 380);
      return () => window.clearTimeout(timer);
    }
  }, [practiceMode, practiceDone, ply, opening, timelineFens, recordProgress]);

  const handlePracticeMove = (move: Move) => {
    if (!practiceMode || practiceDone) return;
    const expected = opening.moves[ply];
    if (!expected) return;

    if (move.uci === expected.uci) {
      playChessSound(move.captured ? 'capture' : 'move');
      setPracticeError(false);
      setPly((p) => p + 1);
    } else {
      playChessSound('error');
      setPracticeError(true);
    }
  };

  const currentFen = timelineFens[ply] || INITIAL_FEN;
  const activeMoveNote = ply > 0 ? opening.moves[ply - 1] : null;
  const lastMoveCoords =
    activeMoveNote && activeMoveNote.uci.length >= 4
      ? { from: activeMoveNote.uci.slice(0, 2), to: activeMoveNote.uci.slice(2, 4) }
      : null;

  return (
    <div className="space-y-5">
      {/* Search and Category Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5C5A54] dark:text-[#A3A199] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar apertura por nombre o código ECO (ej. C50, Siciliana)..."
            className="w-full min-h-[48px] rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] pl-10 pr-4 text-sm text-[#1F1E1B] dark:text-[#F1F0EC] placeholder:text-[#5C5A54] dark:placeholder:text-[#A3A199] focus:outline-none focus:border-[#81B64C]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {OPENING_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                category === cat
                  ? 'bg-[#81B64C] text-[#0E1311]'
                  : 'border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] text-[#5C5A54] dark:text-[#A3A199] hover:text-[#1F1E1B] dark:hover:text-[#F1F0EC]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Openings List */}
        <div className="lg:col-span-4 rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] divide-y divide-[#D3CFC5]/60 dark:divide-[#3D3B37]/60 max-h-[540px] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="p-4 text-sm text-[#5C5A54] dark:text-[#A3A199]">
              No se encontraron aperturas para ese filtro.
            </p>
          ) : (
            filtered.map((op) => {
              const active = op.id === opening.id;
              const mastered = progressMap[op.id]?.status === 'completed';
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setSelectedId(op.id)}
                  className={`w-full min-h-[56px] p-3.5 text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                    active
                      ? 'bg-[#81B64C]/15 text-[#1F1E1B] dark:text-[#F1F0EC]'
                      : 'hover:bg-[#ECE6D8]/60 dark:hover:bg-[#302E2B]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#5C5A54] dark:text-[#A3A199]">
                      <span className="font-mono-chess font-semibold text-[#81B64C]">{op.eco}</span>
                      <span aria-hidden="true">·</span>
                      <span>{op.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{op.playerColor === 'w' ? 'Blancas' : 'Negras'}</span>
                    </div>
                    <p className="mt-0.5 text-sm font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] truncate">
                      {op.name}
                    </p>
                  </div>
                  {mastered && <CheckCircle2 className="w-4 h-4 text-[#81B64C] shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        {/* Opening Player & Theory */}
        <div className="lg:col-span-8 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7 max-w-[520px] w-full">
            <ChessBoard
              fen={currentFen}
              orientation={opening.playerColor}
              interactive={practiceMode && !practiceDone}
              allowedColor={opening.playerColor}
              lastMove={lastMoveCoords}
              onMove={handlePracticeMove}
            />

            {/* Player Controls */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {!practiceMode ? (
                <>
                  <button
                    type="button"
                    onClick={() => setPly(0)}
                    disabled={ply === 0}
                    aria-label="Ir al inicio"
                    className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronsLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPly((p) => Math.max(0, p - 1))}
                    disabled={ply === 0}
                    aria-label="Jugada anterior"
                    className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPly((p) => Math.min(opening.moves.length, p + 1))}
                    disabled={ply >= opening.moves.length}
                    aria-label="Siguiente jugada"
                    className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPly(opening.moves.length)}
                    disabled={ply >= opening.moves.length}
                    aria-label="Ir al final"
                    className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronsRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPly(0);
                      setPracticeDone(false);
                      setPracticeError(false);
                      setPracticeMode(true);
                    }}
                    className="flex-1 min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-[#81B64C] px-4 text-xs font-semibold text-[#0E1311] hover:brightness-105 transition whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>Practicar línea</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPracticeMode(false);
                    setPracticeError(false);
                  }}
                  className="w-full min-h-[48px] rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] px-4 text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] cursor-pointer"
                >
                  Volver al modo estudio
                </button>
              )}
            </div>
          </div>

          <div className="xl:col-span-5 rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-5 space-y-4">
            <div>
              <p className="text-xs font-medium text-[#81B64C]">
                ECO {opening.eco} · {opening.category} · Juegas con{' '}
                {opening.playerColor === 'w' ? 'Blancas' : 'Negras'}
              </p>
              <h3 className="mt-1 font-serif text-xl font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                {opening.name}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5C5A54] dark:text-[#A3A199]">
                {opening.summary}
              </p>
            </div>

            {practiceMode && (
              <div
                className={`rounded-xl p-3.5 text-xs border ${
                  practiceDone
                    ? 'border-[#81B64C]/50 bg-[#81B64C]/10 text-[#81B64C]'
                    : practiceError
                      ? 'border-[#E04F5F]/50 bg-[#E04F5F]/10 text-[#E04F5F]'
                      : 'border-[#81B64C]/40 bg-[#81B64C]/10 text-[#1F1E1B] dark:text-[#F1F0EC]'
                }`}
              >
                {practiceDone
                  ? '¡Línea completada sin errores! Apertura registrada como dominada.'
                  : practiceError
                    ? `Esa no es la jugada teórica. Pista: mueve hacia ${opening.moves[ply]?.san}.`
                    : `Modo práctica activo: ejecuta la siguiente jugada de ${opening.playerColor === 'w' ? 'Blancas' : 'Negras'}.`}
              </div>
            )}

            {/* Move list */}
            <div className="flex flex-wrap gap-1.5">
              {opening.moves.map((m, idx) => {
                const isCurrent = ply === idx + 1;
                const moveNumber = Math.floor(idx / 2) + 1;
                return (
                  <button
                    key={`${m.uci}-${idx}`}
                    type="button"
                    disabled={practiceMode}
                    onClick={() => setPly(idx + 1)}
                    className={`px-2.5 py-1.5 rounded-lg font-mono-chess text-xs transition cursor-pointer ${
                      isCurrent
                        ? 'bg-[#81B64C] text-[#0E1311] font-bold'
                        : 'bg-[#F1EFEA] dark:bg-[#21201D] text-[#1F1E1B] dark:text-[#F1F0EC] hover:bg-[#ECE6D8] dark:hover:bg-[#302E2B]'
                    }`}
                  >
                    {idx % 2 === 0 ? `${moveNumber}. ` : ''}
                    {m.san}
                  </button>
                );
              })}
            </div>

            {activeMoveNote && (
              <div className="rounded-xl bg-[#F1EFEA] dark:bg-[#21201D] border border-[#D3CFC5] dark:border-[#3D3B37] p-3.5">
                <p className="font-mono-chess text-xs font-bold text-[#81B64C] mb-1">
                  Jugada: {activeMoveNote.san}
                </p>
                <p className="text-xs leading-relaxed text-[#1F1E1B] dark:text-[#F1F0EC]">
                  {activeMoveNote.comment}
                </p>
              </div>
            )}

            <div>
              <h4 className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] mb-1.5">
                Ideas estratégicas clave
              </h4>
              <ul className="space-y-1 text-xs text-[#5C5A54] dark:text-[#A3A199] list-disc pl-4">
                {opening.keyIdeas.map((idea) => (
                  <li key={idea}>{idea}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#F5B041]/40 bg-[#F5B041]/10 p-3 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#F5B041] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[#F5B041]">Trampa común a vigilar</p>
                <p className="text-xs text-[#1F1E1B] dark:text-[#F1F0EC] mt-0.5 leading-relaxed">
                  {opening.trapWarning}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
