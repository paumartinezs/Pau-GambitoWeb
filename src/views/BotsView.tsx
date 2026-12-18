import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trophy,
  Undo2,
} from 'lucide-react';
import { ChessBoard } from '../components/ChessBoard';
import { ChessPieceSvg } from '../components/ChessPieceSvg';
import { useAuth } from '../context/AuthContext';
import { CHESS_BOTS } from '../data/bots';
import { chooseBotMove } from '../engine/chessAI';
import {
  buildPgnFromMoves,
  getGameStatus,
  INITIAL_FEN,
  makeMoveUci,
  parseFen,
} from '../engine/chessEngine';
import { ChessBot, Color, Move, Square } from '../types/chess';
import { playChessSound } from '../utils/sound';

interface BotsViewProps {
  onAnalyzePgn: (pgn: string) => void;
}

interface HistoryEntry {
  fen: string;
  san: string;
  from: Square;
  to: Square;
}

export const BotsView: React.FC<BotsViewProps> = ({ onAnalyzePgn }) => {
  const { progressMap, recordProgress } = useAuth();
  const [selectedBot, setSelectedBot] = useState<ChessBot>(CHESS_BOTS[1]); // Mateo 800 default
  const [playerColor, setPlayerColor] = useState<Color>('w');
  const [orientation, setOrientation] = useState<Color>('w');

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [thinking, setThinking] = useState(false);
  const victoryRecordedRef = useRef(false);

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
  const lastMove =
    history.length > 0
      ? { from: history[history.length - 1].from, to: history[history.length - 1].to }
      : null;

  const startNewGame = useCallback(
    (newColor: Color = playerColor, newBot: ChessBot = selectedBot) => {
      setPlayerColor(newColor);
      setOrientation(newColor);
      setSelectedBot(newBot);
      setHistory([]);
      setThinking(false);
      victoryRecordedRef.current = false;
    },
    [playerColor, selectedBot],
  );

  // Record victory once if player checkmates the bot
  useEffect(() => {
    if (
      gameStatus.isCheckmate &&
      gameStatus.winner === playerColor &&
      !victoryRecordedRef.current
    ) {
      victoryRecordedRef.current = true;
      playChessSound('success');
      void recordProgress(selectedBot.id, 'bot', 'defeated');
    }
  }, [gameStatus, playerColor, selectedBot.id, recordProgress]);

  // Bot turn automation
  useEffect(() => {
    if (isGameOver) return;
    if (currentTurn !== botColor) return;

    setThinking(true);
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
              san: applied.move.san,
              from: applied.move.from,
              to: applied.move.to,
            },
          ]);
        }
      }
      setThinking(false);
    }, 360);

    return () => {
      window.clearTimeout(timer);
      setThinking(false);
    };
  }, [isGameOver, currentTurn, botColor, currentFen, selectedBot]);

  const handlePlayerMove = (move: Move) => {
    if (isGameOver || thinking || currentTurn !== playerColor) return;
    const applied = makeMoveUci(currentFen, move.uci);
    if (!applied) return;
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
        san: applied.move.san,
        from: applied.move.from,
        to: applied.move.to,
      },
    ]);
  };

  const handleUndo = () => {
    if (thinking || history.length === 0) return;
    // Undo back to player's turn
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

  const movePairs = useMemo(() => {
    const pairs: { num: number; w?: string; b?: string }[] = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        w: history[i]?.san,
        b: history[i + 1]?.san,
      });
    }
    return pairs;
  }, [history]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#171D1A] dark:text-[#F3EFE6]">
            Bots por Elo
          </h1>
          <p className="text-sm text-[#56615B] dark:text-[#A7B3AC] mt-1">
            Elige rival y color, practica partidas completas y envíalas al análisis con IA.
          </p>
        </div>

        {/* Side selector */}
        <div className="inline-flex rounded-xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] p-1 self-start">
          <button
            type="button"
            onClick={() => startNewGame('w', selectedBot)}
            className={`min-h-[42px] px-4 rounded-lg text-xs font-semibold transition cursor-pointer ${
              playerColor === 'w'
                ? 'bg-[#D9AE4E] text-[#0E1311]'
                : 'text-[#56615B] dark:text-[#A7B3AC]'
            }`}
          >
            Jugar Blancas
          </button>
          <button
            type="button"
            onClick={() => startNewGame('b', selectedBot)}
            className={`min-h-[42px] px-4 rounded-lg text-xs font-semibold transition cursor-pointer ${
              playerColor === 'b'
                ? 'bg-[#D9AE4E] text-[#0E1311]'
                : 'text-[#56615B] dark:text-[#A7B3AC]'
            }`}
          >
            Jugar Negras
          </button>
        </div>
      </div>

      {/* 6 Bots Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {CHESS_BOTS.map((bot) => {
          const active = bot.id === selectedBot.id;
          const defeated = progressMap[bot.id]?.status === 'defeated';
          return (
            <button
              key={bot.id}
              type="button"
              onClick={() => startNewGame(playerColor, bot)}
              className={`rounded-2xl border p-3.5 text-left transition flex flex-col justify-between min-h-[126px] cursor-pointer ${
                active
                  ? 'border-[#D9AE4E] bg-[#D9AE4E]/12'
                  : 'border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] hover:border-[#D9AE4E]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center border border-[#33403A]/40 bg-[#151C19]"
                  style={{ borderColor: bot.accentColor }}
                >
                  <div className="w-7 h-7">
                    <ChessPieceSvg type={bot.signaturePiece} color="w" />
                  </div>
                </div>
                {defeated && <CheckCircle2 className="w-4 h-4 text-[#4FB279] shrink-0" />}
              </div>

              <div className="mt-2.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-bold text-[#171D1A] dark:text-[#F3EFE6] truncate">
                    {bot.name}
                  </span>
                  <span
                    className="font-mono-chess text-xs font-bold shrink-0"
                    style={{ color: bot.accentColor }}
                  >
                    {bot.elo}
                  </span>
                </div>
                <p className="text-[11px] text-[#56615B] dark:text-[#A7B3AC] truncate mt-0.5">
                  {bot.title}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Board & Match Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 max-w-[560px] w-full mx-auto lg:mx-0">
          {/* Opponent bar */}
          <div className="mb-2.5 flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#151C19] border"
                style={{ borderColor: selectedBot.accentColor }}
              >
                <div className="w-6 h-6">
                  <ChessPieceSvg type={selectedBot.signaturePiece} color={botColor} />
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#171D1A] dark:text-[#F3EFE6]">
                  {selectedBot.name} ·{' '}
                  <span className="font-mono-chess text-[#D9AE4E]">{selectedBot.elo}</span>
                </p>
                <p className="text-[11px] text-[#56615B] dark:text-[#A7B3AC]">
                  {thinking ? 'Calculando respuesta...' : selectedBot.style}
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-[#56615B] dark:text-[#A7B3AC]">
              {botColor === 'w' ? 'Blancas' : 'Negras'}
            </span>
          </div>

          <ChessBoard
            fen={currentFen}
            orientation={orientation}
            interactive={!isGameOver && !thinking && currentTurn === playerColor}
            allowedColor={playerColor}
            lastMove={lastMove}
            onMove={handlePlayerMove}
          />

          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={thinking || history.length === 0}
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] text-xs font-semibold text-[#171D1A] dark:text-[#F3EFE6] disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
              <span>Deshacer</span>
            </button>
            <button
              type="button"
              onClick={() => startNewGame(playerColor, selectedBot)}
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] text-xs font-semibold text-[#171D1A] dark:text-[#F3EFE6] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#D9AE4E]" />
              <span>Reiniciar</span>
            </button>
            <button
              type="button"
              onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] text-xs font-semibold text-[#171D1A] dark:text-[#F3EFE6] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Voltear</span>
            </button>
            <button
              type="button"
              onClick={handleExportToAnalysis}
              disabled={history.length === 0}
              className="min-h-[48px] flex items-center justify-center gap-1.5 rounded-xl bg-[#4FB279] px-3 text-xs font-semibold text-[#0E1311] disabled:opacity-40 hover:brightness-105 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="truncate">Analizar IA</span>
            </button>
          </div>
        </div>

        {/* Info & Move Log */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] p-5">
            <p className="text-xs font-medium text-[#D9AE4E]">
              {selectedBot.title} · {selectedBot.elo} Elo
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold text-[#171D1A] dark:text-[#F3EFE6]">
              Contra {selectedBot.name}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#56615B] dark:text-[#A7B3AC]">
              {selectedBot.bio}
            </p>

            {isGameOver && (
              <div className="mt-4 rounded-xl border border-[#D9AE4E]/50 bg-[#D9AE4E]/12 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[#D9AE4E]" />
                  <p className="text-sm font-bold text-[#171D1A] dark:text-[#F3EFE6]">
                    {gameStatus.isCheckmate
                      ? gameStatus.winner === playerColor
                        ? `¡Victoria por jaque mate contra ${selectedBot.name}!`
                        : `${selectedBot.name} ganó por jaque mate.`
                      : `Tablas (${gameStatus.drawReason}).`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportToAnalysis}
                  className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-[#D9AE4E] text-xs font-semibold text-[#0E1311] hover:brightness-105 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Analizar esta partida con IA</span>
                </button>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#D3CBB8] dark:border-[#33403A] bg-white dark:bg-[#1E2723] p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#171D1A] dark:text-[#F3EFE6]">
                Registro de jugadas
              </h3>
              <span className="font-mono-chess text-xs text-[#56615B] dark:text-[#A7B3AC]">
                {history.length} medias jugadas
              </span>
            </div>

            {movePairs.length === 0 ? (
              <p className="text-xs text-[#56615B] dark:text-[#A7B3AC]">
                {playerColor === 'w'
                  ? 'Mueve cualquier pieza blanca para iniciar la partida.'
                  : `${selectedBot.name} realiza la primera jugada con Blancas...`}
              </p>
            ) : (
              <div className="max-h-[300px] overflow-y-auto space-y-1 font-mono-chess text-xs pr-1">
                {movePairs.map((pair) => (
                  <div
                    key={pair.num}
                    className="grid grid-cols-12 items-center py-1 px-2 rounded-lg odd:bg-[#F7F4EC] dark:odd:bg-[#151C19]"
                  >
                    <span className="col-span-2 text-[#56615B] dark:text-[#A7B3AC]">
                      {pair.num}.
                    </span>
                    <span className="col-span-5 font-semibold text-[#171D1A] dark:text-[#F3EFE6]">
                      {pair.w || ''}
                    </span>
                    <span className="col-span-5 font-semibold text-[#171D1A] dark:text-[#F3EFE6]">
                      {pair.b || ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
