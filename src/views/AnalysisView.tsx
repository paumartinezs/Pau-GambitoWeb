import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  RefreshCw,
  Save,
  Send,
  Sparkles,
} from 'lucide-react';
import coachPortraitImg from '../assets/images/ai_coach_portrait_1797596517833.jpg';
import { ChessBoard } from '../components/ChessBoard';
import { ClassificationBadge } from '../components/ClassificationBadge';
import { useAuth } from '../context/AuthContext';
import { SAMPLE_GAMES } from '../data/sampleGames';
import { evaluateBoardWhiteCp, getBestMoveEvaluation } from '../engine/chessAI';
import { INITIAL_FEN, makeMoveSan, makeMoveUci, parsePgn } from '../engine/chessEngine';
import {
  AnalyzedGameRecord,
  AnalyzedMoveEntry,
  Color,
  MoveClassification,
} from '../types/chess';

interface AnalysisViewProps {
  externalPgn?: string | null;
  externalSavedGame?: AnalyzedGameRecord | null;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

function formatEvalLabel(evalCp: number): string {
  if (Math.abs(evalCp) >= 9000) {
    return evalCp > 0 ? '+M' : '-M';
  }
  const pawns = evalCp / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

function evalToWhitePercent(evalCp: number): number {
  // Smooth sigmoid mapping centipawns [-800, +800] -> [5%, 95%]
  const clamped = Math.max(-1200, Math.min(1200, evalCp));
  const pct = 50 + 45 * Math.tanh(clamped / 360);
  return Math.round(pct);
}

export const AnalysisView: React.FC<AnalysisViewProps> = ({
  externalPgn,
  externalSavedGame,
}) => {
  const { saveAnalyzedGame } = useAuth();
  const [pgnInput, setPgnInput] = useState(SAMPLE_GAMES[0].pgn);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Omit<AnalyzedGameRecord, 'uid'> | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  const [activePly, setActivePly] = useState(0); // 0 = initial, 1..N = after move
  const [orientation, setOrientation] = useState<Color>('w');
  const [showBestArrow, setShowBestArrow] = useState(true);

  // Streaming Coach Chat state
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatQuestion, setChatQuestion] = useState('');
  const [chatStreaming, setChatStreaming] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (externalSavedGame) {
      setPgnInput(externalSavedGame.pgn);
      setAnalysis(externalSavedGame);
      setActivePly(externalSavedGame.moves.length);
      setSavedFlag(true);
      setErrorMsg(null);
      setChatHistory([]);
    }
  }, [externalSavedGame]);

  useEffect(() => {
    if (externalPgn) {
      setPgnInput(externalPgn);
      setSavedFlag(false);
      setErrorMsg(null);
      setChatHistory([]);
      void runGeminiAnalysis(externalPgn);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPgn]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [chatHistory]);

  const runGeminiAnalysis = async (sourcePgn: string = pgnInput) => {
    setErrorMsg(null);
    setSavedFlag(false);
    const parsed = parsePgn(sourcePgn);
    if (parsed.error || parsed.moves.length === 0) {
      setErrorMsg(parsed.error || 'No se encontraron jugadas válidas en el PGN.');
      return;
    }

    setAnalyzing(true);
    try {
      // Compute local minimax baseline per ply so Gemini receives grounded centipawn context
      const engineEnriched = parsed.moves.map((m) => {
        const bestBefore = getBestMoveEvaluation(m.fenBefore, 2);
        const evalAfter = evaluateBoardWhiteCp(m.fenAfter);
        return {
          ply: m.ply,
          san: m.san,
          uci: m.uci,
          engineEvalCp: evalAfter,
          engineBestUci: bestBefore?.bestUci || '',
        };
      });

      const title =
        parsed.headers.Event && parsed.headers.Event !== '?'
          ? parsed.headers.Event
          : `${parsed.headers.White || 'Blancas'} vs ${parsed.headers.Black || 'Negras'}`;

      const response = await fetch('/api/analyze-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          whitePlayer: parsed.headers.White || 'Blancas',
          blackPlayer: parsed.headers.Black || 'Negras',
          result: parsed.result,
          pgn: sourcePgn,
          moves: engineEnriched,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Error del servidor (${response.status})`);
      }

      const aiMoveMap = new Map<number, Record<string, unknown>>();
      if (Array.isArray(data.moves)) {
        for (const item of data.moves) {
          aiMoveMap.set(Number(item.ply), item);
        }
      }

      const mergedMoves: AnalyzedMoveEntry[] = parsed.moves.map((m, i) => {
        const aiItem = aiMoveMap.get(m.ply);
        const rawClass = String(aiItem?.classification || 'GOOD').toUpperCase();
        const validClasses: MoveClassification[] = [
          'BRILLIANT',
          'GREAT',
          'BEST',
          'EXCELLENT',
          'GOOD',
          'INACCURACY',
          'MISTAKE',
          'BLUNDER',
        ];
        const classification: MoveClassification = validClasses.includes(
          rawClass as MoveClassification,
        )
          ? (rawClass as MoveClassification)
          : 'GOOD';

        return {
          ply: m.ply,
          moveNumber: m.moveNumber,
          color: m.color,
          san: m.san,
          uci: m.uci,
          from: m.from,
          to: m.to,
          fenBefore: m.fenBefore,
          fenAfter: m.fenAfter,
          evalCp: Number(aiItem?.evalCp ?? engineEnriched[i].engineEvalCp ?? 0),
          classification,
          comment: String(aiItem?.comment || 'Jugada analizada.'),
          bestMove: String(aiItem?.bestMove || engineEnriched[i].engineBestUci || ''),
        };
      });

      const record: Omit<AnalyzedGameRecord, 'uid'> = {
        gameId: `game_${Date.now()}`,
        title,
        whitePlayer: parsed.headers.White || 'Blancas',
        blackPlayer: parsed.headers.Black || 'Negras',
        result: parsed.result,
        pgn: sourcePgn,
        whiteAccuracy: Math.max(0, Math.min(100, Math.round(Number(data.whiteAccuracy ?? 75)))),
        blackAccuracy: Math.max(0, Math.min(100, Math.round(Number(data.blackAccuracy ?? 75)))),
        summary: String(data.summary || ''),
        keyTip: String(data.keyTip || ''),
        moves: mergedMoves,
      };

      setAnalysis(record);
      setActivePly(mergedMoves.length > 0 ? 1 : 0);
      setChatHistory([]);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudo completar el análisis con Gemini.';
      setErrorMsg(
        `${msg} (Nota: el análisis con Gemini requiere el servidor activo con GEMINI_API_KEY).`,
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const activeMove = useMemo(() => {
    if (!analysis || activePly <= 0) return null;
    return analysis.moves[activePly - 1] || null;
  }, [analysis, activePly]);

  const currentFen = useMemo(() => {
    if (!analysis) {
      const parsed = parsePgn(pgnInput);
      return parsed.initialFen || INITIAL_FEN;
    }
    if (activePly <= 0) return INITIAL_FEN;
    return activeMove?.fenAfter || INITIAL_FEN;
  }, [analysis, activePly, activeMove, pgnInput]);

  const currentEvalCp = activeMove ? activeMove.evalCp : 20;
  const whitePct = evalToWhitePercent(currentEvalCp);

  // Convert activeMove.bestMove (SAN or UCI) to arrow on activeMove.fenBefore
  const bestMoveArrow = useMemo(() => {
    if (!showBestArrow || !activeMove || !activeMove.bestMove) return null;
    const candidate = activeMove.bestMove.trim();
    if (!candidate) return null;
    const byUci = makeMoveUci(activeMove.fenBefore, candidate);
    if (byUci && byUci.move.uci !== activeMove.uci) {
      return { from: byUci.move.from, to: byUci.move.to, color: '#81B64C' };
    }
    const bySan = makeMoveSan(activeMove.fenBefore, candidate);
    if (bySan && bySan.move.uci !== activeMove.uci) {
      return { from: bySan.move.from, to: bySan.move.to, color: '#81B64C' };
    }
    return null;
  }, [showBestArrow, activeMove]);

  const handleSaveCloud = async () => {
    if (!analysis) return;
    await saveAnalyzedGame(analysis);
    setSavedFlag(true);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = chatQuestion.trim();
    if (!q || chatStreaming) return;

    setChatError(null);
    const userMsg: ChatMessage = { id: `u_${Date.now()}`, role: 'user', text: q };
    const assistantId = `a_${Date.now()}`;
    const nextHistory = [...chatHistory, userMsg];
    setChatHistory([...nextHistory, { id: assistantId, role: 'assistant', text: '' }]);
    setChatQuestion('');
    setChatStreaming(true);

    try {
      const res = await fetch('/api/coach-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fen: currentFen,
          moveSan: activeMove?.san,
          moveClassification: activeMove?.classification,
          pgnContext: analysis?.pgn || pgnInput,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          question: q,
        }),
      });

      if (!res.ok || !res.body) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Error ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === '[DONE]') continue;
          try {
            const parsed = JSON.parse(payload);
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.text) {
              setChatHistory((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, text: m.text + parsed.text } : m,
                ),
              );
            }
          } catch {
            // ignore partial JSON frames
          }
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo conectar con el Entrenador IA.';
      setChatError(msg);
      setChatHistory((prev) => prev.filter((m) => m.id !== assistantId || m.text.length > 0));
    } finally {
      setChatStreaming(false);
    }
  };

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#D3CFC5] dark:border-[#3D3B37] pb-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
            Análisis de Partidas con IA
          </h1>
          <p className="text-sm text-[#5C5A54] dark:text-[#A3A199] mt-1">
            Revisión jugada a jugada con precisión, clasificación y entrenador personal en directo.
          </p>
        </div>

        {analysis && (
          <button
            type="button"
            onClick={handleSaveCloud}
            disabled={savedFlag}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#81B64C] px-4 text-xs font-semibold text-[#0E1311] disabled:opacity-70 hover:brightness-105 transition whitespace-nowrap cursor-pointer self-start"
          >
            {savedFlag ? (
              <>
                <BookmarkCheck className="w-4 h-4" />
                <span>Guardado en historial</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Guardar análisis</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* PGN Input + 3 Sample Games */}
      <section className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC]">
            Partidas de ejemplo listas:
          </span>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_GAMES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  setPgnInput(sample.pgn);
                  setErrorMsg(null);
                }}
                className="min-h-[40px] rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F1EFEA] dark:bg-[#21201D] px-3 py-1.5 text-xs font-medium text-[#1F1E1B] dark:text-[#F1F0EC] hover:border-[#81B64C] transition cursor-pointer"
              >
                {sample.title}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={pgnInput}
          onChange={(e) => setPgnInput(e.target.value)}
          rows={4}
          aria-label="Entrada de partida en formato PGN"
          placeholder="Pega aquí el PGN de tu partida (ej. 1. e4 e5 2. Cf3 Cc6...)"
          className="w-full rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F1EFEA] dark:bg-[#21201D] p-3.5 font-mono-chess text-xs text-[#1F1E1B] dark:text-[#F1F0EC] focus:outline-none focus:border-[#81B64C]"
        />

        {errorMsg && (
          <p className="text-xs font-medium text-[#E04F5F]">{errorMsg}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#5C5A54] dark:text-[#A3A199]">
            Admite notación estándar PGN en inglés (Nf3, Qxf7#, O-O).
          </p>
          <button
            type="button"
            onClick={() => void runGeminiAnalysis(pgnInput)}
            disabled={analyzing}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#81B64C] px-5 text-xs font-semibold text-[#0E1311] hover:brightness-105 disabled:opacity-60 transition cursor-pointer"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analizando con Gemini...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Analizar partida con IA</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Main Analysis Workspace */}
      {analysis && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Eval Bar + Board */}
          <div className="lg:col-span-6 space-y-3">
            {/* Accuracy Header */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-3 flex items-center justify-between">
                <div className="min-w-0">
                  <span className="text-[11px] text-[#5C5A54] dark:text-[#A3A199] block">Blancas</span>
                  <span className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] truncate block">
                    {analysis.whitePlayer}
                  </span>
                </div>
                <span className="font-mono-chess text-lg font-bold text-[#81B64C]">
                  {analysis.whiteAccuracy}%
                </span>
              </div>
              <div className="rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-3 flex items-center justify-between">
                <div className="min-w-0">
                  <span className="text-[11px] text-[#5C5A54] dark:text-[#A3A199] block">Negras</span>
                  <span className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] truncate block">
                    {analysis.blackPlayer}
                  </span>
                </div>
                <span className="font-mono-chess text-lg font-bold text-[#81B64C]">
                  {analysis.blackAccuracy}%
                </span>
              </div>
            </div>

            {/* Eval Bar + Chessboard Row */}
            <div className="flex items-stretch gap-2.5">
              {/* Vertical Eval Bar */}
              <div
                className="w-6 sm:w-7 rounded-lg overflow-hidden border border-[#3D3B37] bg-[#21201D] flex flex-col justify-end relative shrink-0"
                title={`Evaluación: ${formatEvalLabel(currentEvalCp)}`}
              >
                <div
                  className="w-full bg-[#FAF5E8] transition-all duration-300"
                  style={{ height: `${whitePct}%` }}
                />
                <span
                  className={`absolute left-1/2 -translate-x-1/2 font-mono-chess text-[9px] font-bold leading-none ${
                    whitePct >= 50 ? 'bottom-1.5 text-[#0E1311]' : 'top-1.5 text-[#F1F0EC]'
                  }`}
                >
                  {formatEvalLabel(currentEvalCp)}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <ChessBoard
                  fen={currentFen}
                  orientation={orientation}
                  interactive={false}
                  lastMove={
                    activeMove ? { from: activeMove.from, to: activeMove.to } : null
                  }
                  hintArrow={bestMoveArrow}
                  moveBadge={
                    activeMove
                      ? {
                          square: activeMove.to,
                          classification: activeMove.classification,
                        }
                      : null
                  }
                />
              </div>
            </div>

            {/* Playback Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActivePly(0)}
                disabled={activePly === 0}
                aria-label="Inicio de la partida"
                className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] disabled:opacity-40 cursor-pointer"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActivePly((p) => Math.max(0, p - 1))}
                disabled={activePly === 0}
                aria-label="Jugada anterior"
                className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActivePly((p) => Math.min(analysis.moves.length, p + 1))}
                disabled={activePly >= analysis.moves.length}
                aria-label="Siguiente jugada"
                className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActivePly(analysis.moves.length)}
                disabled={activePly >= analysis.moves.length}
                aria-label="Final de la partida"
                className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] disabled:opacity-40 cursor-pointer"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                className="min-h-[48px] px-3 flex items-center justify-center gap-1.5 rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Voltear</span>
              </button>
              <button
                type="button"
                onClick={() => setShowBestArrow((v) => !v)}
                className={`min-h-[48px] px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  showBestArrow
                    ? 'border-[#81B64C] bg-[#81B64C]/15 text-[#81B64C]'
                    : 'border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] text-[#5C5A54] dark:text-[#A3A199]'
                }`}
              >
                Flecha mejor jugada
              </button>
            </div>
          </div>

          {/* Right Column: Move Comment, Summary, Move Grid, Streaming Coach */}
          <div className="lg:col-span-6 space-y-4">
            {/* Active Move Breakdown */}
            <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-5">
              {activeMove ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-chess text-lg font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                        {activeMove.moveNumber}
                        {activeMove.color === 'w' ? '.' : '...'} {activeMove.san}
                      </span>
                      <ClassificationBadge classification={activeMove.classification} withLabel />
                    </div>
                    <span className="font-mono-chess text-xs text-[#5C5A54] dark:text-[#A3A199]">
                      Eval {formatEvalLabel(activeMove.evalCp)}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#1F1E1B] dark:text-[#F1F0EC]">
                    {activeMove.comment}
                  </p>
                  {activeMove.bestMove && (
                    <p className="text-xs text-[#81B64C] font-medium">
                      Alternativa recomendada:{' '}
                      <span className="font-mono-chess font-bold">{activeMove.bestMove}</span>
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <h2 className="font-serif text-lg font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                    Resumen de la partida
                  </h2>
                  <p className="text-sm leading-relaxed text-[#5C5A54] dark:text-[#A3A199]">
                    {analysis.summary}
                  </p>
                  <p className="text-xs font-medium text-[#81B64C]">
                    Consejo clave: {analysis.keyTip}
                  </p>
                </div>
              )}
            </div>

            {/* Summary & Tip card when viewing moves */}
            {activeMove && (
              <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-4 space-y-1.5">
                <p className="text-xs font-semibold text-[#81B64C]">Veredicto del Gran Maestro</p>
                <p className="text-xs leading-relaxed text-[#5C5A54] dark:text-[#A3A199]">
                  {analysis.summary}
                </p>
                <p className="text-xs font-medium text-[#1F1E1B] dark:text-[#F1F0EC] pt-1">
                  Consejo clave: {analysis.keyTip}
                </p>
              </div>
            )}

            {/* Interactive Move List */}
            <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-4">
              <h3 className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] mb-2.5">
                Jugadas analizadas ({analysis.moves.length})
              </h3>
              <div className="max-h-[210px] overflow-y-auto flex flex-wrap gap-1.5 pr-1">
                {analysis.moves.map((m) => {
                  const selected = m.ply === activePly;
                  return (
                    <button
                      key={m.ply}
                      type="button"
                      onClick={() => setActivePly(m.ply)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-mono-chess text-xs transition cursor-pointer ${
                        selected
                          ? 'bg-[#81B64C] text-[#0E1311] font-bold'
                          : 'bg-[#F1EFEA] dark:bg-[#21201D] text-[#1F1E1B] dark:text-[#F1F0EC] hover:bg-[#ECE6D8] dark:hover:bg-[#302E2B]'
                      }`}
                    >
                      <span>
                        {m.color === 'w' ? `${m.moveNumber}.` : ''}
                        {m.san}
                      </span>
                      <ClassificationBadge classification={m.classification} size="sm" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Streaming AI Coach Chat */}
            <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-4 space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={coachPortraitImg}
                  alt="Gran Maestro Aurelio, Entrenador IA"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-xl object-cover border border-[#81B64C]/60 shrink-0"
                />
                <div>
                  <h3 className="text-sm font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                    Entrenador IA · Consulta la posición actual
                  </h3>
                  <p className="text-[11px] text-[#5C5A54] dark:text-[#A3A199]">
                    Pregunta qué plan seguir o por qué falló una jugada en este tablero.
                  </p>
                </div>
              </div>

              <div className="max-h-[200px] overflow-y-auto space-y-2 pr-1">
                {chatHistory.length === 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      '¿Por qué es importante esta jugada?',
                      '¿Cuál es el plan principal aquí?',
                      '¿Qué amenaza el rival en esta posición?',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setChatQuestion(preset)}
                        className="text-left text-[11px] px-2.5 py-1.5 rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] text-[#5C5A54] dark:text-[#A3A199] hover:border-[#81B64C] hover:text-[#1F1E1B] dark:hover:text-[#F1F0EC] cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                )}

                {chatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-3 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#81B64C]/15 text-[#1F1E1B] dark:text-[#F1F0EC] ml-6'
                        : 'bg-[#F1EFEA] dark:bg-[#21201D] text-[#1F1E1B] dark:text-[#F1F0EC] mr-4 border border-[#D3CFC5] dark:border-[#3D3B37]'
                    }`}
                  >
                    <span className="block text-[10px] font-semibold text-[#81B64C] mb-0.5">
                      {msg.role === 'user' ? 'Tú' : 'Gran Maestro Aurelio'}
                    </span>
                    {msg.text || '...'}
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              {chatError && (
                <p className="text-xs text-[#E04F5F]">{chatError}</p>
              )}

              <form onSubmit={handleSendChat} className="flex items-center gap-2">
                <input
                  type="text"
                  value={chatQuestion}
                  onChange={(e) => setChatQuestion(e.target.value)}
                  placeholder="Pregunta sobre esta posición..."
                  className="flex-1 min-h-[48px] rounded-xl border border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F1EFEA] dark:bg-[#21201D] px-3.5 text-xs text-[#1F1E1B] dark:text-[#F1F0EC] focus:outline-none focus:border-[#81B64C]"
                />
                <button
                  type="submit"
                  disabled={chatStreaming || !chatQuestion.trim()}
                  aria-label="Enviar pregunta al entrenador"
                  className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl bg-[#81B64C] text-[#0E1311] disabled:opacity-45 cursor-pointer"
                >
                  {chatStreaming ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
