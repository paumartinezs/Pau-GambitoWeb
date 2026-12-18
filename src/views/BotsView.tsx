import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Play,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Undo2,
  X,
} from 'lucide-react';
import { BotAvatar } from '../components/BotAvatar';
import { BoardArrow, ChessBoard, PremoveRequest } from '../components/ChessBoard';
import { ChessPieceSvg } from '../components/ChessPieceSvg';
import { ClassificationBadge, CLASSIFICATION_META } from '../components/ClassificationBadge';
import { useAppearance } from '../context/AppearanceContext';
import { useAuth } from '../context/AuthContext';
import { CHESS_BOTS } from '../data/bots';
import {
  chooseBotMove,
  classifyMoveByEvalLoss,
  evaluateBoardWhiteCp,
  getBestMoveEvaluation,
  getOpponentThreatArrow,
} from '../engine/chessAI';
import {
  buildPgnFromMoves,
  getGameStatus,
  INITIAL_FEN,
  makeMoveUci,
  parseFen,
} from '../engine/chessEngine';
import {
  BotGameConfig,
  ChessBot,
  Color,
  ColorPreference,
  Move,
  MoveClassification,
  Square,
} from '../types/chess';
import { playChessSound } from '../utils/sound';

interface BotsViewProps {
  onAnalyzePgn: (pgn: string) => void;
}

interface HistoryEntry {
  fen: string;
  fenBefore: string;
  san: string;
  uci: string;
  from: Square;
  to: Square;
  color: Color;
  evalCp: number;
  evalLossCp?: number;
  classification?: MoveClassification;
  comment?: string;
  bestMoveSan?: string;
}

const DEFAULT_CONFIG: BotGameConfig = {
  colorPreference: 'w',
  showEvalBar: true,
  showAssistance: false,
  showMoveComments: true,
  showThreatArrows: true,
  difficultyElo: CHESS_BOTS[1].elo,
};

function formatEvalLabel(evalCp: number): string {
  if (Math.abs(evalCp) >= 9000) {
    return evalCp > 0 ? '+M' : '-M';
  }
  const pawns = evalCp / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

function evalToWhitePercent(evalCp: number): number {
  const clamped = Math.max(-1200, Math.min(1200, evalCp));
  return Math.round(50 + 45 * Math.tanh(clamped / 360));
}

// Interruptor accesible reutilizable para opciones de partida
const SettingToggle: React.FC<{
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className="w-full min-h-[52px] flex items-center justify-between gap-4 py-2.5 px-3 rounded-md hover:bg-[#E7E4DC]/70 dark:hover:bg-[#302E2B] transition-colors text-left cursor-pointer"
  >
    <div className="min-w-0">
      <p className="text-sm font-medium text-[#1F1E1B] dark:text-[#F1F0EC]">{label}</p>
      <p className="text-xs text-[#5C5A54] dark:text-[#A3A199]">{description}</p>
    </div>
    <span
      aria-hidden="true"
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
        checked ? 'bg-[#81B64C]' : 'bg-[#BDB9AE] dark:bg-[#494741]'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transform transition-transform duration-200 mt-0.5 ${
          checked ? 'translate-x-5.5' : 'translate-x-0.5'
        }`}
      />
    </span>
  </button>
);

export const BotsView: React.FC<BotsViewProps> = ({ onAnalyzePgn }) => {
  const { progressMap, recordProgress } = useAuth();
  const { settings: appearance } = useAppearance();

  // Máquina de estados: pantalla de configuración previa vs partida activa
  const [phase, setPhase] = useState<'setup' | 'playing'>('setup');
  const [selectedBot, setSelectedBot] = useState<ChessBot>(CHESS_BOTS[1]); // Mateo 800
  const [config, setConfig] = useState<BotGameConfig>(DEFAULT_CONFIG);

  const [playerColor, setPlayerColor] = useState<Color>('w');
  const [orientation, setOrientation] = useState<Color>('w');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [thinking, setThinking] = useState(false);

  // Estado de premove en cola y aviso si el premove dejó de ser legal
  const [queuedPremove, setQueuedPremove] = useState<PremoveRequest | null>(null);
  const [premoveNotice, setPremoveNotice] = useState<string | null>(null);

  const victoryRecordedRef = useRef(false);
  const moveLogEndRef = useRef<HTMLDivElement | null>(null);

  const currentFen = history.length > 0 ? history[history.length - 1].fen : INITIAL_FEN;
  const fenTimeline = useMemo(
    () => [INITIAL_FEN, ...history.map((h) => h.fen)],
    [history],
  );
  const gameStatus = useMemo(
    () => getGameStatus(currentFen, fenTimeline),
    [currentFen, fenTimeline],
  );

  const isGameOver = gameStatus.isCheckmate || gameStatus.isDraw;
  const botColor: Color = playerColor === 'w' ? 'b' : 'w';
  const currentTurn = parseFen(currentFen).turn;
  const isPlayerTurn = currentTurn === playerColor;

  const lastEntry = history.length > 0 ? history[history.length - 1] : null;
  const lastMove = lastEntry ? { from: lastEntry.from, to: lastEntry.to } : null;

  // Evaluación actual en centipeones (desde Blancas)
  const currentEvalCp = useMemo(() => {
    if (lastEntry) return lastEntry.evalCp;
    return evaluateBoardWhiteCp(INITIAL_FEN);
  }, [lastEntry]);
  const whiteEvalPct = evalToWhitePercent(currentEvalCp);

  // Desplazamiento suave del registro de jugadas
  useEffect(() => {
    if (phase === 'playing') {
      moveLogEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [history.length, phase]);

  // Limpiar aviso de premove tras unos segundos
  useEffect(() => {
    if (!premoveNotice) return;
    const t = window.setTimeout(() => setPremoveNotice(null), 2600);
    return () => window.clearTimeout(t);
  }, [premoveNotice]);

  // Asistencia táctica: calcula la mejor jugada sugerida para el jugador cuando está activa
  const assistanceMove = useMemo(() => {
    if (phase !== 'playing' || !config.showAssistance || isGameOver || !isPlayerTurn || thinking) {
      return null;
    }
    const best = getBestMoveEvaluation(currentFen, 2);
    if (!best) return null;
    const applied = makeMoveUci(currentFen, best.bestUci);
    if (!applied) return null;
    return {
      from: applied.move.from,
      to: applied.move.to,
      san: applied.move.san,
    };
  }, [phase, config.showAssistance, isGameOver, isPlayerTurn, thinking, currentFen]);

  // Flecha de amenaza táctica del bot
  const botThreat = useMemo(() => {
    if (phase !== 'playing' || !config.showThreatArrows || isGameOver || history.length === 0) {
      return null;
    }
    return getOpponentThreatArrow(currentFen, botColor, 1);
  }, [phase, config.showThreatArrows, isGameOver, history.length, currentFen, botColor]);

  // Selección de dificultad vinculada al Elo del bot
  const selectBotById = (bot: ChessBot) => {
    setSelectedBot(bot);
    setConfig((prev) => ({ ...prev, difficultyElo: bot.elo }));
  };

  const handleDifficultySlider = (index: number) => {
    const bot = CHESS_BOTS[Math.max(0, Math.min(CHESS_BOTS.length - 1, index))];
    if (bot) selectBotById(bot);
  };

  const selectedBotIndex = Math.max(
    0,
    CHESS_BOTS.findIndex((b) => b.id === selectedBot.id),
  );

  // Inicia una nueva partida aplicando el color elegido o aleatorio
  const startMatch = useCallback(
    (botOverride?: ChessBot, prefOverride?: ColorPreference) => {
      const botToPlay = botOverride || selectedBot;
      const pref = prefOverride || config.colorPreference;
      const resolvedColor: Color =
        pref === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : pref;

      setSelectedBot(botToPlay);
      setPlayerColor(resolvedColor);
      setOrientation(resolvedColor);
      setHistory([]);
      setThinking(false);
      setQueuedPremove(null);
      setPremoveNotice(null);
      victoryRecordedRef.current = false;
      setPhase('playing');
    },
    [selectedBot, config.colorPreference],
  );

  // Registra victoria si el jugador da jaque mate al bot
  useEffect(() => {
    if (
      phase === 'playing' &&
      gameStatus.isCheckmate &&
      gameStatus.winner === playerColor &&
      !victoryRecordedRef.current
    ) {
      victoryRecordedRef.current = true;
      playChessSound('success');
      void recordProgress(selectedBot.id, 'bot', 'defeated');
    }
  }, [phase, gameStatus, playerColor, selectedBot.id, recordProgress]);

  // Aplica una jugada del jugador y calcula su clasificación real por pérdida de evaluación
  const executePlayerMove = useCallback(
    (fenBefore: string, uci: string) => {
      const applied = makeMoveUci(fenBefore, uci);
      if (!applied) return false;

      const evalData = classifyMoveByEvalLoss(fenBefore, applied.move.uci, 2);
      const nextStatus = getGameStatus(applied.fen);
      if (nextStatus.inCheck) {
        playChessSound('check');
      } else {
        playChessSound(applied.move.captured ? 'capture' : 'move');
      }

      const entry: HistoryEntry = {
        fen: applied.fen,
        fenBefore,
        san: applied.move.san,
        uci: applied.move.uci,
        from: applied.move.from,
        to: applied.move.to,
        color: applied.move.color,
        evalCp: evalData ? evalData.evalAfterWhiteCp : evaluateBoardWhiteCp(applied.fen),
        evalLossCp: evalData?.evalLossCp,
        classification: evalData?.classification,
        comment: evalData?.comment,
        bestMoveSan: evalData?.bestMoveSan,
      };

      setHistory((prev) => [...prev, entry]);
      return true;
    },
    [],
  );

  // Ejecución automática del premove cuando llega el turno del jugador
  useEffect(() => {
    if (phase !== 'playing' || isGameOver || thinking || !isPlayerTurn || !queuedPremove) {
      return;
    }
    const candidateUci = `${queuedPremove.from}${queuedPremove.to}${queuedPremove.promotion || ''}`;
    setQueuedPremove(null);

    const ok = executePlayerMove(currentFen, candidateUci);
    if (!ok) {
      // Reintentar con coronación a dama si el premove era un peón que llega a octava
      const okPromo = executePlayerMove(currentFen, `${queuedPremove.from}${queuedPremove.to}q`);
      if (!okPromo) {
        setPremoveNotice('Premove cancelado: dejó de ser legal tras la jugada del bot.');
      }
    }
  }, [phase, isGameOver, thinking, isPlayerTurn, queuedPremove, currentFen, executePlayerMove]);

  // Turno automático del bot con breve pausa natural para que sea visible la animación y permita premove
  useEffect(() => {
    if (phase !== 'playing' || isGameOver) return;
    if (currentTurn !== botColor) return;

    setThinking(true);
    const delayMs = selectedBot.searchDepth >= 3 ? 650 : 520;
    const timer = window.setTimeout(() => {
      const result = chooseBotMove(currentFen, selectedBot.searchDepth, selectedBot.noiseCp);
      if (result) {
        const applied = makeMoveUci(currentFen, result.move.uci);
        if (applied) {
          const nextStatus = getGameStatus(applied.fen);
          if (nextStatus.inCheck) {
            playChessSound('check');
          } else {
            playChessSound(applied.move.captured ? 'capture' : 'move');
          }
          setHistory((prev) => [
            ...prev,
            {
              fen: applied.fen,
              fenBefore: currentFen,
              san: applied.move.san,
              uci: applied.move.uci,
              from: applied.move.from,
              to: applied.move.to,
              color: applied.move.color,
              evalCp: result.evalCp,
            },
          ]);
        }
      }
      setThinking(false);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      setThinking(false);
    };
  }, [phase, isGameOver, currentTurn, botColor, currentFen, selectedBot]);

  const handlePlayerMove = (move: Move) => {
    if (isGameOver || thinking || !isPlayerTurn) return;
    executePlayerMove(currentFen, move.uci);
  };

  const handleUndo = () => {
    if (thinking || history.length === 0) return;
    setQueuedPremove(null);
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      if (prev.length === 1 && playerColor === 'w') return [];
      const removeCount = currentTurn === playerColor && prev.length >= 2 ? 2 : 1;
      return prev.slice(0, prev.length - removeCount);
    });
  };

  const handleExportToAnalysis = () => {
    let resultStr = '*';
    if (gameStatus.isCheckmate) {
      resultStr = gameStatus.winner === 'w' ? '1-0' : '0-1';
    } else if (gameStatus.isDraw) {
      resultStr = '1/2-1/2';
    }
    const pgn = buildPgnFromMoves(
      history.map((h) => h.san),
      {
        Event: `Duelo contra ${selectedBot.name} (${selectedBot.elo})`,
        White: playerColor === 'w' ? 'Tú' : `${selectedBot.name} (${selectedBot.elo})`,
        Black: playerColor === 'b' ? 'Tú' : `${selectedBot.name} (${selectedBot.elo})`,
        Result: resultStr,
      },
      resultStr,
    );
    onAnalyzePgn(pgn);
  };

  // Agrupar jugadas por pares (Blancas / Negras) conservando sus clasificaciones
  const movePairs = useMemo(() => {
    const pairs: { num: number; w?: HistoryEntry; b?: HistoryEntry }[] = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        w: history[i],
        b: history[i + 1],
      });
    }
    return pairs;
  }, [history]);

  // Última jugada del jugador con comentario de clasificación
  const latestClassifiedMove = useMemo(() => {
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].classification) return history[i];
    }
    return null;
  }, [history]);

  // Flechas adicionales sobre el tablero (amenaza del bot)
  const extraArrows = useMemo<BoardArrow[]>(() => {
    const list: BoardArrow[] = [];
    if (botThreat && config.showThreatArrows) {
      list.push({
        from: botThreat.from,
        to: botThreat.to,
        color: '#FA412D',
        opacity: 0.62,
      });
    }
    return list;
  }, [botThreat, config.showThreatArrows]);

  // Sugerencia de asistencia (flecha + resaltado de pieza de origen)
  const hintArrow = useMemo<BoardArrow | null>(() => {
    if (!assistanceMove) return null;
    return {
      from: assistanceMove.from,
      to: assistanceMove.to,
      color: '#81B64C',
      opacity: 0.78,
    };
  }, [assistanceMove]);

  const highlightSquares = useMemo<Square[]>(() => {
    if (!assistanceMove) return [];
    return [assistanceMove.from];
  }, [assistanceMove]);

  // =========================================================
  // VISTA 1: PANTALLA DE CONFIGURACIÓN PREVIA A LA PARTIDA
  // =========================================================
  if (phase === 'setup') {
    return (
      <div className="space-y-6 animate-view-enter">
        <div className="border-b border-[#D3CFC5] dark:border-[#3D3B37] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
              Jugar contra bots
            </h1>
            <p className="text-sm text-[#5C5A54] dark:text-[#A3A199] mt-1">
              Selecciona rival, color y ayudas de entrenamiento antes de empezar.
            </p>
          </div>
          <p className="font-mono-chess text-xs text-[#5C5A54] dark:text-[#A3A199]">
            {CHESS_BOTS.filter((b) => progressMap[b.id]?.status === 'defeated').length}/{CHESS_BOTS.length} derrotados
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna izquierda: Catálogo de 6 bots */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-xs font-semibold tracking-wide text-[#5C5A54] dark:text-[#A3A199]">
              Elige tu rival
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {CHESS_BOTS.map((bot, idx) => {
                const active = bot.id === selectedBot.id;
                const defeated = progressMap[bot.id]?.status === 'defeated';
                return (
                  <button
                    key={bot.id}
                    type="button"
                    onClick={() => selectBotById(bot)}
                    style={{ animationDelay: `${idx * 40}ms` }}
                    aria-pressed={active}
                    className={`animate-stagger-item g-btn-press rounded-lg border p-3.5 text-left flex flex-col gap-3 cursor-pointer ${
                      active
                        ? 'border-[#81B64C] bg-[#81B64C]/10 shadow-[0_0_0_1px_#81B64C]'
                        : 'border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] hover:border-[#81B64C]/55'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <BotAvatar bot={bot} size="lg" />
                      {defeated && (
                        <CheckCircle2
                          className="w-4 h-4 text-[#81B64C] shrink-0"
                          aria-label="Bot derrotado"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="text-sm font-bold text-[#1F1E1B] dark:text-[#F1F0EC] truncate">
                          {bot.name}
                        </span>
                        <span className="font-mono-chess text-xs font-semibold text-[#81B64C] shrink-0">
                          {bot.elo}
                        </span>
                      </div>
                      <p className="text-xs text-[#5C5A54] dark:text-[#A3A199] truncate mt-0.5">
                        {bot.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Nivel de dificultad vinculado al Elo */}
            <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="bot-difficulty-slider"
                  className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC]"
                >
                  Nivel de dificultad (Elo vinculado)
                </label>
                <span className="font-mono-chess text-sm font-bold text-[#81B64C]">
                  {selectedBot.elo} Elo
                </span>
              </div>
              <input
                id="bot-difficulty-slider"
                type="range"
                min={0}
                max={CHESS_BOTS.length - 1}
                step={1}
                value={selectedBotIndex}
                onChange={(e) => handleDifficultySlider(Number(e.target.value))}
                className="w-full accent-[#81B64C] cursor-pointer"
                aria-label="Nivel de dificultad por Elo"
              />
              <div className="flex justify-between font-mono-chess text-[11px] text-[#5C5A54] dark:text-[#A3A199]">
                {CHESS_BOTS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => selectBotById(b)}
                    className={`cursor-pointer hover:text-[#1F1E1B] dark:hover:text-[#F1F0EC] ${
                      b.id === selectedBot.id ? 'text-[#81B64C] font-bold' : ''
                    }`}
                  >
                    {b.elo}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Columna derecha: Perfil del bot elegido + Opciones de partida */}
          <div className="lg:col-span-5 rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] overflow-hidden shadow-sm">
            {/* Cabecera con retrato */}
            <div className="p-5 flex items-center gap-4 border-b border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F7F6F2] dark:bg-[#21201D]">
              <BotAvatar bot={selectedBot} size="xl" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#5C5A54] dark:text-[#A3A199]">
                  {selectedBot.title} · <span className="font-mono-chess text-[#81B64C] font-semibold">{selectedBot.elo} Elo</span>
                </p>
                <h2 className="mt-0.5 font-serif text-2xl font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                  {selectedBot.name}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5C5A54] dark:text-[#A3A199]">
                  {selectedBot.bio}
                </p>
              </div>
            </div>

            <div className="p-5 space-y-5">
              {/* Selector de color: Blancas / Negras / Aleatorio */}
              <div>
                <p className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] mb-2">
                  Jugar con
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'w', label: 'Blancas', piece: 'w' as const },
                      { id: 'b', label: 'Negras', piece: 'b' as const },
                      { id: 'random', label: 'Aleatorio', piece: null },
                    ] as const
                  ).map((opt) => {
                    const active = config.colorPreference === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({ ...prev, colorPreference: opt.id }))
                        }
                        aria-pressed={active}
                        className={`g-btn-press min-h-[48px] rounded-md border flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer ${
                          active
                            ? 'border-[#81B64C] bg-[#81B64C]/14 text-[#1F1E1B] dark:text-[#F1F0EC]'
                            : 'border-[#D3CFC5] dark:border-[#3D3B37] bg-[#F7F6F2] dark:bg-[#302E2B] text-[#5C5A54] dark:text-[#A3A199]'
                        }`}
                      >
                        {opt.piece ? (
                          <span className="w-5 h-5 shrink-0">
                            <ChessPieceSvg
                              type="k"
                              color={opt.piece}
                              styleVariant={appearance.pieceStyle}
                            />
                          </span>
                        ) : (
                          <span className="font-mono-chess text-sm leading-none">?</span>
                        )}
                        <span className="whitespace-nowrap">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Opciones ON / OFF */}
              <div className="border-t border-[#D3CFC5] dark:border-[#3D3B37] pt-3 divide-y divide-[#D3CFC5]/50 dark:divide-[#3D3B37]/60">
                <SettingToggle
                  label="Barra de evaluación"
                  description="Muestra la ventaja estimada junto al tablero"
                  checked={config.showEvalBar}
                  onChange={(v) => setConfig((prev) => ({ ...prev, showEvalBar: v }))}
                />
                <SettingToggle
                  label="Asistencia"
                  description="Resalta la pieza y sugiere la mejor jugada"
                  checked={config.showAssistance}
                  onChange={(v) => setConfig((prev) => ({ ...prev, showAssistance: v }))}
                />
                <SettingToggle
                  label="Comentarios de jugada"
                  description="Etiquetas y símbolos estilo chess.com por cada jugada"
                  checked={config.showMoveComments}
                  onChange={(v) => setConfig((prev) => ({ ...prev, showMoveComments: v }))}
                />
                <SettingToggle
                  label="Flechas de amenaza del bot"
                  description="Indica en rojo las capturas o jaques que amenaza el rival"
                  checked={config.showThreatArrows}
                  onChange={(v) => setConfig((prev) => ({ ...prev, showThreatArrows: v }))}
                />
              </div>

              {/* Botón principal de inicio */}
              <button
                type="button"
                onClick={() => startMatch(selectedBot, config.colorPreference)}
                className="g-btn-press w-full min-h-[52px] rounded-md bg-[#81B64C] hover:bg-[#95BB4A] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Iniciar partida</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // VISTA 2: PARTIDA ACTIVA
  // =========================================================
  return (
    <div className="space-y-4 animate-view-enter">
      {/* Barra superior compacta */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D3CFC5] dark:border-[#3D3B37] pb-3">
        <div>
          <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
            Contra {selectedBot.name}
          </h1>
          <p className="text-xs text-[#5C5A54] dark:text-[#A3A199]">
            {selectedBot.title} · <span className="font-mono-chess">{selectedBot.elo} Elo</span> · Juegas con{' '}
            {playerColor === 'w' ? 'Blancas' : 'Negras'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setQueuedPremove(null);
            setPhase('setup');
          }}
          className="g-btn-press min-h-[42px] px-3.5 rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] flex items-center gap-1.5 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Configurar partida</span>
        </button>
      </div>

      {/* Espacio principal: Tablero + Panel denso lateral */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Columna izquierda: Barra de evaluación + Tablero */}
        <div className="lg:col-span-7 max-w-[600px] w-full mx-auto lg:mx-0 space-y-2.5">
          {/* Franja del rival */}
          <div className="flex items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <BotAvatar bot={selectedBot} size="sm" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] truncate">
                  {selectedBot.name}{' '}
                  <span className="font-mono-chess text-xs text-[#5C5A54] dark:text-[#A3A199]">
                    ({selectedBot.elo})
                  </span>
                </p>
                <p className="text-[11px] text-[#5C5A54] dark:text-[#A3A199] truncate">
                  {thinking
                    ? 'Pensando...'
                    : botThreat && config.showThreatArrows
                      ? `Amenaza: ${botThreat.san}`
                      : selectedBot.style}
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-[#5C5A54] dark:text-[#A3A199] shrink-0">
              {botColor === 'w' ? 'Blancas' : 'Negras'}
            </span>
          </div>

          {/* Tablero + Barra de evaluación */}
          <div className="flex items-stretch gap-2">
            {config.showEvalBar && (
              <div
                aria-label={`Evaluación de la posición: ${formatEvalLabel(currentEvalCp)}`}
                title={`Evaluación: ${formatEvalLabel(currentEvalCp)}`}
                className="w-6 sm:w-7 rounded-md overflow-hidden border border-[#3D3B37] bg-[#262522] flex flex-col justify-end relative shrink-0"
              >
                <div
                  className="w-full bg-[#F1F0EC] transition-all duration-300"
                  style={{ height: `${whiteEvalPct}%` }}
                />
                <span
                  className={`absolute left-1/2 -translate-x-1/2 font-mono-chess text-[9px] font-bold leading-none ${
                    whiteEvalPct >= 50 ? 'bottom-1.5 text-[#1F1E1B]' : 'top-1.5 text-[#F1F0EC]'
                  }`}
                >
                  {formatEvalLabel(currentEvalCp)}
                </span>
              </div>
            )}

            <div className="flex-1 min-w-0">
              <ChessBoard
                fen={currentFen}
                orientation={orientation}
                interactive={!isGameOver && !thinking && isPlayerTurn}
                allowedColor={playerColor}
                lastMove={lastMove}
                hintArrow={hintArrow}
                extraArrows={extraArrows}
                highlightSquares={highlightSquares}
                moveBadge={
                  config.showMoveComments && lastEntry?.classification
                    ? { square: lastEntry.to, classification: lastEntry.classification }
                    : null
                }
                onMove={handlePlayerMove}
                allowPremove={!isGameOver && (thinking || !isPlayerTurn)}
                premoveColor={playerColor}
                queuedPremove={queuedPremove}
                onQueuePremove={setQueuedPremove}
              />
            </div>
          </div>

          {/* Franja del jugador + Indicador de premove */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 min-h-[30px]">
            <p className="text-xs font-medium text-[#1F1E1B] dark:text-[#F1F0EC]">
              Tú · {playerColor === 'w' ? 'Blancas' : 'Negras'}
              {assistanceMove && (
                <span className="ml-2 text-[#81B64C] font-mono-chess">
                  Sugerencia: {assistanceMove.san}
                </span>
              )}
            </p>

            {queuedPremove && (
              <button
                type="button"
                onClick={() => setQueuedPremove(null)}
                aria-label="Cancelar premove"
                className="g-btn-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#E55C4B]/18 border border-[#E55C4B]/55 text-xs font-semibold text-[#E55C4B] cursor-pointer"
              >
                <span className="font-mono-chess">
                  Premove: {queuedPremove.from}-{queuedPremove.to}
                </span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {premoveNotice && (
            <p className="text-xs text-[#FFA459] px-1">{premoveNotice}</p>
          )}

          {/* Controles inferiores de partida */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={thinking || history.length === 0}
              aria-label="Deshacer última jugada"
              className="g-btn-press min-h-[46px] flex items-center justify-center gap-1.5 rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
              <span>Deshacer</span>
            </button>
            <button
              type="button"
              onClick={() => startMatch(selectedBot, config.colorPreference)}
              aria-label="Reiniciar partida"
              className="g-btn-press min-h-[46px] flex items-center justify-center gap-1.5 rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reiniciar</span>
            </button>
            <button
              type="button"
              onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
              aria-label="Voltear tablero"
              className="g-btn-press min-h-[46px] flex items-center justify-center gap-1.5 rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Voltear</span>
            </button>
            <button
              type="button"
              onClick={handleExportToAnalysis}
              disabled={history.length === 0}
              aria-label="Analizar partida con IA"
              className="g-btn-press min-h-[46px] flex items-center justify-center gap-1.5 rounded-md bg-[#81B64C] hover:bg-[#95BB4A] px-3 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="truncate">Analizar IA</span>
            </button>
          </div>

          <p className="text-[11px] text-[#5C5A54] dark:text-[#A3A199] px-1">
            Clic derecho sostenido (o pulsación larga en móvil) dibuja flechas · Clic derecho simple resalta casilla · Esc limpia todo.
          </p>
        </div>

        {/* Columna derecha: Comentario de jugada + Resultado + Tabla densa de jugadas */}
        <div className="lg:col-span-5 space-y-4">
          {/* Resultado final si acabó la partida */}
          {isGameOver && (
            <div className="animate-stagger-item rounded-lg border border-[#81B64C] bg-[#81B64C]/12 p-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-5 h-5 text-[#81B64C] shrink-0" />
                <p className="text-sm font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                  {gameStatus.isCheckmate
                    ? gameStatus.winner === playerColor
                      ? `Victoria por jaque mate contra ${selectedBot.name}.`
                      : `${selectedBot.name} ganó por jaque mate.`
                    : `Tablas (${gameStatus.drawReason}).`}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => startMatch(selectedBot, config.colorPreference)}
                  className="g-btn-press min-h-[44px] rounded-md bg-[#81B64C] hover:bg-[#95BB4A] text-xs font-semibold text-white cursor-pointer"
                >
                  Revancha
                </button>
                <button
                  type="button"
                  onClick={handleExportToAnalysis}
                  className="g-btn-press min-h-[44px] rounded-md border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] cursor-pointer"
                >
                  Revisar con IA
                </button>
              </div>
            </div>
          )}

          {/* Tarjeta de comentario de jugada (pérdida real de centipeones) */}
          {config.showMoveComments && (
            <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#5C5A54] dark:text-[#A3A199]">
                  Comentario de jugada
                </h2>
                {latestClassifiedMove?.evalLossCp !== undefined && (
                  <span className="font-mono-chess text-[11px] text-[#5C5A54] dark:text-[#A3A199]">
                    Δ -{(latestClassifiedMove.evalLossCp / 100).toFixed(2)}
                  </span>
                )}
              </div>

              {latestClassifiedMove && latestClassifiedMove.classification ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono-chess text-base font-bold text-[#1F1E1B] dark:text-[#F1F0EC]">
                      {latestClassifiedMove.san}
                    </span>
                    <ClassificationBadge
                      classification={latestClassifiedMove.classification}
                      withLabel
                    />
                  </div>
                  <p className="text-xs leading-relaxed text-[#5C5A54] dark:text-[#A3A199]">
                    {latestClassifiedMove.comment}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[#5C5A54] dark:text-[#A3A199]">
                  Realiza tu primera jugada para ver su evaluación y clasificación en directo.
                </p>
              )}
            </div>
          )}

          {/* Ajustes rápidos durante la partida */}
          <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] p-3 grid grid-cols-2 gap-1.5">
            {(
              [
                { key: 'showEvalBar', label: 'Barra eval.' },
                { key: 'showAssistance', label: 'Asistencia' },
                { key: 'showMoveComments', label: 'Comentarios' },
                { key: 'showThreatArrows', label: 'Amenazas' },
              ] as const
            ).map((opt) => {
              const active = config[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() =>
                    setConfig((prev) => ({ ...prev, [opt.key]: !prev[opt.key] }))
                  }
                  className={`min-h-[38px] rounded-md px-2.5 text-xs font-medium border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#81B64C]/70 bg-[#81B64C]/12 text-[#1F1E1B] dark:text-[#F1F0EC]'
                      : 'border-[#D3CFC5] dark:border-[#3D3B37] text-[#5C5A54] dark:text-[#A3A199]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  <span
                    className={`font-mono-chess text-[10px] font-bold ${
                      active ? 'text-[#81B64C]' : ''
                    }`}
                  >
                    {active ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Registro denso de jugadas con etiquetas estilo chess.com */}
          <div className="rounded-lg border border-[#D3CFC5] dark:border-[#3D3B37] bg-white dark:bg-[#262522] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#D3CFC5] dark:border-[#3D3B37] flex items-center justify-between bg-[#F7F6F2] dark:bg-[#21201D]">
              <h3 className="text-xs font-semibold text-[#1F1E1B] dark:text-[#F1F0EC]">
                Notación
              </h3>
              <span className="font-mono-chess text-[11px] text-[#5C5A54] dark:text-[#A3A199]">
                {history.length} medias jugadas
              </span>
            </div>

            {movePairs.length === 0 ? (
              <p className="p-4 text-xs text-[#5C5A54] dark:text-[#A3A199]">
                {playerColor === 'w'
                  ? 'Mueve una pieza blanca para comenzar.'
                  : `${selectedBot.name} realiza la apertura...`}
              </p>
            ) : (
              <div className="max-h-[300px] overflow-y-auto g-scroll divide-y divide-[#D3CFC5]/40 dark:divide-[#3D3B37]/40 font-mono-chess text-xs">
                {movePairs.map((pair) => (
                  <div
                    key={pair.num}
                    className="grid grid-cols-12 items-center px-3 py-1.5 odd:bg-[#F7F6F2]/70 dark:odd:bg-[#21201D]/60"
                  >
                    <span className="col-span-2 text-[#5C5A54] dark:text-[#A3A199]">
                      {pair.num}.
                    </span>
                    <span className="col-span-5 flex items-center gap-1.5 font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] min-w-0">
                      {pair.w && (
                        <>
                          <span className="truncate">{pair.w.san}</span>
                          {config.showMoveComments && pair.w.classification && (
                            <span
                              title={CLASSIFICATION_META[pair.w.classification].label}
                              className="inline-flex items-center gap-1 shrink-0"
                            >
                              <ClassificationBadge classification={pair.w.classification} size="xs" />
                            </span>
                          )}
                        </>
                      )}
                    </span>
                    <span className="col-span-5 flex items-center gap-1.5 font-semibold text-[#1F1E1B] dark:text-[#F1F0EC] min-w-0">
                      {pair.b && (
                        <>
                          <span className="truncate">{pair.b.san}</span>
                          {config.showMoveComments && pair.b.classification && (
                            <span
                              title={CLASSIFICATION_META[pair.b.classification].label}
                              className="inline-flex items-center gap-1 shrink-0"
                            >
                              <ClassificationBadge classification={pair.b.classification} size="xs" />
                            </span>
                          )}
                        </>
                      )}
                    </span>
                  </div>
                ))}
                <div ref={moveLogEndRef} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
