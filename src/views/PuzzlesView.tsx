import React, { useEffect, useState } from 'react';
import { CheckCircle2, ChevronRight, HelpCircle, RotateCcw, RefreshCw, XCircle } from 'lucide-react';
import { ChessBoard } from '../components/ChessBoard';
import { useAuth } from '../context/AuthContext';
import { TACTICAL_PUZZLES } from '../data/puzzles';
import { getGameStatus, makeMoveUci, parseFen } from '../engine/chessEngine';
import { Color, Move, Square } from '../types/chess';
import { playChessSound } from '../utils/sound';

export const PuzzlesView: React.FC = () => {
  const { profile, progressMap, recordProgress } = useAuth();
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const puzzle = TACTICAL_PUZZLES[puzzleIndex];

  const [fen, setFen] = useState(puzzle.fen);
  const [stepIdx, setStepIdx] = useState(0);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [status, setStatus] = useState<'solving' | 'waiting_bot' | 'wrong' | 'solved'>('solving');
  const [showHint, setShowHint] = useState(false);
  const [usedAssist, setUsedAssist] = useState(false);
  const [orientation, setOrientation] = useState<Color>('w');

  useEffect(() => {
    const p = TACTICAL_PUZZLES[puzzleIndex];
    const startTurn = parseFen(p.fen).turn;
    setFen(p.fen);
    setStepIdx(0);
    setLastMove(null);
    setStatus('solving');
    setShowHint(false);
    setUsedAssist(false);
    setOrientation(startTurn);
  }, [puzzleIndex]);

  const playerColor = parseFen(puzzle.fen).turn;

  const handleRetry = () => {
    setFen(puzzle.fen);
    setStepIdx(0);
    setLastMove(null);
    setStatus('solving');
    setShowHint(false);
  };

  const handleShowHint = () => {
    setShowHint(true);
    setUsedAssist(true);
  };

  const hintArrow = (() => {
    if (!showHint || status === 'solved') return null;
    const expected = puzzle.solutionUci[stepIdx];
    if (!expected || expected.length < 4) return null;
    return {
      from: expected.slice(0, 2),
      to: expected.slice(2, 4),
      color: '#81B64C',
    };
  })();

  const handleMove = (move: Move) => {
    if (status !== 'solving') return;
    const expectedUci = puzzle.solutionUci[stepIdx];

    // Also accept immediate checkmate even if alternate square delivers mate
    const applied = makeMoveUci(fen, move.uci);
    if (!applied) return;
    const gameAfter = getGameStatus(applied.fen);

    const isLastStep = stepIdx === puzzle.solutionUci.length - 1;
    const isCorrectMove =
      move.uci === expectedUci || (isLastStep && gameAfter.isCheckmate);

    if (!isCorrectMove) {
      playChessSound('error');
      setStatus('wrong');
      setUsedAssist(true);
      void recordProgress(puzzle.id, 'puzzle', 'started', -10, 'reset');
      return;
    }

    setFen(applied.fen);
    setLastMove({ from: move.from, to: move.to });
    setShowHint(false);

    if (isLastStep || gameAfter.isCheckmate) {
      playChessSound('success');
      setStatus('solved');
      const delta = usedAssist ? 8 : 15;
      void recordProgress(puzzle.id, 'puzzle', 'completed', delta, 'increment');
      return;
    }

    // Play move sound and schedule opponent automatic reply
    playChessSound(move.captured ? 'capture' : 'move');
    setStatus('waiting_bot');

    const replyUci = puzzle.solutionUci[stepIdx + 1];
    window.setTimeout(() => {
      const replyApplied = makeMoveUci(applied.fen, replyUci);
      if (replyApplied) {
        setFen(replyApplied.fen);
        setLastMove({ from: replyApplied.move.from, to: replyApplied.move.to });
        playChessSound(replyApplied.move.captured ? 'capture' : 'move');
        setStepIdx((prev) => prev + 2);
        setStatus('solving');
      }
    }, 420);
  };

  const handleNext = () => {
    setPuzzleIndex((prev) => (prev + 1) % TACTICAL_PUZZLES.length);
  };

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D3CFC5] dark:border-[#3D3B37] pb-4">
        <div>
          <p className="text-xs font-medium text-[#5C5A54] dark:text-[#A3A199]">
            Puzle {puzzleIndex + 1} de {TACTICAL_PUZZLES.length} · {puzzle.elo} Elo · {puzzle.theme}
          </p>
          <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
            {puzzle.title}
          </h1>
        </div>

        <div className="flex items-center gap-5 text-sm">
          <div>
            <span className="text-xs text-[#5C5A54] dark:text-[#A3A199] block">Elo Táctico</span>
            <span className="font-mono-chess text-lg font-bold text-[#81B64C]">
              {profile.puzzleElo}
            </span>
          </div>
          <div>
            <span className="text-xs text-[#5C5A54] dark:text-[#A3A199] block">Racha</span>
            <span className="font-mono-chess text-lg font-bold text-[#81B64C]">
              {profile.puzzleStreak}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Chessboard column */}
        <div className="lg:col-span-7 max-w-[560px] w-full mx-auto lg:mx-0">
          <ChessBoard
            fen={fen}
            orientation={orientation}
            interactive={status === 'solving'}
            allowedColor={playerColor}
            lastMove={lastMove}
            hintArrow={hintArrow}
            onMove={handleMove}
          />

          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={handleShowHint}
              disabled={status === 'solved'}
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] px-3 text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] hover:border-[#81B64C] disabled:opacity-45 transition cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-[#81B64C]" />
              <span>Pista</span>
            </button>
            <button
              type="button"
              onClick={handleRetry}
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] px-3 text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] hover:border-[#81B64C] transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#81B64C]" />
              <span>Reintentar</span>
            </button>
            <button
              type="button"
              onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] px-3 text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] hover:border-[#81B64C] transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Voltear</span>
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-[#81B64C] px-3 text-xs font-semibold text-[#0E1311] hover:brightness-105 transition cursor-pointer"
            >
              <span>Siguiente</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status, explanation & puzzle selector */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-5">
            <p className="text-sm font-semibold text-[#1F1E1B] dark:text-[#F1F0EC]">
              Turno de las {playerColor === 'w' ? 'Blancas' : 'Negras'}
            </p>
            <p className="mt-1 text-xs text-[#5C5A54] dark:text-[#A3A199]">
              {status === 'solving' && 'Encuentra la mejor continuación táctica en el tablero.'}
              {status === 'waiting_bot' && '¡Buena jugada! El rival responde...'}
              {status === 'wrong' && 'Esa no es la jugada exacta. Pulsa Reintentar para volver a probar.'}
              {status === 'solved' && '¡Ejercicio completado con éxito!'}
            </p>

            {showHint && status !== 'solved' && (
              <div className="mt-4 rounded-xl border border-[#81B64C]/40 bg-[#81B64C]/10 p-3.5 text-sm text-[#1F1E1B] dark:text-[#F1F0EC]">
                <span className="font-semibold text-[#81B64C] block text-xs mb-1">Pista táctica</span>
                {puzzle.hintText}
              </div>
            )}

            {status === 'wrong' && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#E04F5F]/40 bg-[#E04F5F]/10 p-3.5">
                <XCircle className="w-5 h-5 text-[#E04F5F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#E04F5F]">Jugada incorrecta</p>
                  <p className="text-xs text-[#5C5A54] dark:text-[#A3A199] mt-0.5">
                    Revisa las amenazas de jaque, captura o desvío y vuelve a intentarlo.
                  </p>
                </div>
              </div>
            )}

            {status === 'solved' && (
              <div className="mt-4 space-y-3">
                <div className="flex items-start gap-2.5 rounded-xl border border-[#81B64C]/40 bg-[#81B64C]/10 p-3.5">
                  <CheckCircle2 className="w-5 h-5 text-[#81B64C] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#81B64C]">¡Puzle resuelto!</p>
                    <p className="text-sm text-[#1F1E1B] dark:text-[#F1F0EC] mt-1 leading-relaxed">
                      {puzzle.explanation}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleNext}
                  className="w-full min-h-[48px] rounded-xl bg-[#81B64C] text-sm font-semibold text-[#0E1311] hover:brightness-105 transition cursor-pointer"
                >
                  Siguiente puzle
                </button>
              </div>
            )}
          </div>

          {/* Progressive Puzzle Selector */}
          <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-4">
            <h2 className="text-sm font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] mb-3">
              Colección progresiva (620 – 1590 Elo)
            </h2>
            <div className="max-h-[300px] overflow-y-auto divide-y divide-[#D3CFC5]/60 dark:divide-[#3D3B37]/60 pr-1">
              {TACTICAL_PUZZLES.map((item, idx) => {
                const done = progressMap[item.id]?.status === 'completed';
                const active = idx === puzzleIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPuzzleIndex(idx)}
                    className={`w-full min-h-[48px] px-3 py-2 text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                      active
                        ? 'bg-[#81B64C]/15 text-[#1F1E1B] dark:text-[#F1F0EC]'
                        : 'hover:bg-[#ECE6D8]/60 dark:hover:bg-[#25302B]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {idx + 1}. {item.title}
                      </p>
                      <p className="text-xs text-[#5C5A54] dark:text-[#A3A199] truncate">
                        {item.theme}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-chess text-xs text-[#81B64C]">{item.elo}</span>
                      {done && <CheckCircle2 className="w-4 h-4 text-[#81B64C]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
