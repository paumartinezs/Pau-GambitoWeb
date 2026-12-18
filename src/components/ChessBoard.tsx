import React, { useMemo, useState } from 'react';
import { getLegalMoves, indexToSquare, isInCheck, parseFen, squareToIndex } from '../engine/chessEngine';
import { Color, Move, MoveClassification, PieceType, Square } from '../types/chess';
import { ChessPieceSvg } from './ChessPieceSvg';
import { ClassificationBadge } from './ClassificationBadge';

interface ChessBoardProps {
  fen: string;
  orientation?: Color;
  interactive?: boolean;
  allowedColor?: Color | 'both';
  lastMove?: { from: Square; to: Square } | null;
  hintArrow?: { from: Square; to: Square; color?: string } | null;
  highlightSquares?: Square[];
  moveBadge?: { square: Square; classification: MoveClassification } | null;
  onMove?: (move: Move) => void;
}

const PROMOTION_PIECES: { type: PieceType; label: string }[] = [
  { type: 'q', label: 'Dama' },
  { type: 'r', label: 'Torre' },
  { type: 'b', label: 'Alfil' },
  { type: 'n', label: 'Caballo' },
];

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  orientation = 'w',
  interactive = true,
  allowedColor = 'both',
  lastMove = null,
  hintArrow = null,
  highlightSquares = [],
  moveBadge = null,
  onMove,
}) => {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
    color: Color;
    candidates: Move[];
  } | null>(null);

  const state = useMemo(() => parseFen(fen), [fen]);
  const allLegalMoves = useMemo(() => (interactive ? getLegalMoves(fen) : []), [fen, interactive]);

  const inCheckColor = useMemo(() => {
    if (isInCheck(state, state.turn)) return state.turn;
    return null;
  }, [state]);

  const legalMovesForSelected = useMemo(() => {
    if (!selectedSquare) return [];
    return allLegalMoves.filter((m) => m.from === selectedSquare);
  }, [allLegalMoves, selectedSquare]);

  const legalTargetMap = useMemo(() => {
    const map = new Map<Square, Move[]>();
    for (const m of legalMovesForSelected) {
      const existing = map.get(m.to) || [];
      existing.push(m);
      map.set(m.to, existing);
    }
    return map;
  }, [legalMovesForSelected]);

  const canSelectPiece = (pieceColor: Color) => {
    if (!interactive) return false;
    if (pieceColor !== state.turn) return false;
    if (allowedColor === 'both') return true;
    return pieceColor === allowedColor;
  };

  const handleSquareClick = (sq: Square) => {
    if (!interactive) return;

    // 1. If a square is already selected and clicked square is a legal destination
    const movesToTarget = legalTargetMap.get(sq);
    if (selectedSquare && movesToTarget && movesToTarget.length > 0) {
      if (movesToTarget.length > 1 && movesToTarget[0].promotion) {
        setPendingPromotion({
          from: selectedSquare,
          to: sq,
          color: state.turn,
          candidates: movesToTarget,
        });
        return;
      }
      setSelectedSquare(null);
      onMove?.(movesToTarget[0]);
      return;
    }

    // 2. Deselect if clicking the same square
    if (selectedSquare === sq) {
      setSelectedSquare(null);
      return;
    }

    // 3. Select own piece if legal turn
    const idx = squareToIndex(sq);
    const piece = idx >= 0 ? state.board[idx] : null;
    if (piece && canSelectPiece(piece.color)) {
      setSelectedSquare(sq);
      return;
    }

    // 4. Otherwise clear selection
    setSelectedSquare(null);
  };

  const handleChoosePromotion = (promoType: PieceType) => {
    if (!pendingPromotion) return;
    const chosen = pendingPromotion.candidates.find((m) => m.promotion === promoType);
    setPendingPromotion(null);
    setSelectedSquare(null);
    if (chosen) {
      onMove?.(chosen);
    }
  };

  const displaySquares = useMemo(() => {
    const squares: { idx: number; sq: Square; row: number; col: number }[] = [];
    for (let visualRow = 0; visualRow < 8; visualRow++) {
      for (let visualCol = 0; visualCol < 8; visualCol++) {
        const boardRow = orientation === 'w' ? visualRow : 7 - visualRow;
        const boardCol = orientation === 'w' ? visualCol : 7 - visualCol;
        const idx = boardRow * 8 + boardCol;
        squares.push({
          idx,
          sq: indexToSquare(idx),
          row: visualRow,
          col: visualCol,
        });
      }
    }
    return squares;
  }, [orientation]);

  const getVisualCenter = (sq: Square): { x: number; y: number } | null => {
    const idx = squareToIndex(sq);
    if (idx < 0) return null;
    const boardRow = Math.floor(idx / 8);
    const boardCol = idx % 8;
    const vRow = orientation === 'w' ? boardRow : 7 - boardRow;
    const vCol = orientation === 'w' ? boardCol : 7 - boardCol;
    return {
      x: vCol * 100 + 50,
      y: vRow * 100 + 50,
    };
  };

  const arrowCoords = useMemo(() => {
    if (!hintArrow) return null;
    const fromC = getVisualCenter(hintArrow.from);
    const toC = getVisualCenter(hintArrow.to);
    if (!fromC || !toC) return null;
    // Shorten tip slightly so arrowhead sits inside destination square
    const dx = toC.x - fromC.x;
    const dy = toC.y - fromC.y;
    const len = Math.hypot(dx, dy) || 1;
    const shorten = 22;
    return {
      x1: fromC.x,
      y1: fromC.y,
      x2: toC.x - (dx / len) * shorten,
      y2: toC.y - (dy / len) * shorten,
      color: hintArrow.color || '#4FB279',
    };
  }, [hintArrow, orientation]);

  return (
    <div className="relative w-full aspect-square select-none chessboard-surface rounded-xl overflow-hidden shadow-2xl ring-1 ring-[#33403A]">
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
        {displaySquares.map(({ idx, sq, row, col }) => {
          const boardRow = Math.floor(idx / 8);
          const boardCol = idx % 8;
          const isLight = (boardRow + boardCol) % 2 === 0;
          const piece = state.board[idx];
          const isSelected = selectedSquare === sq;
          const isLastMoveSquare = lastMove && (lastMove.from === sq || lastMove.to === sq);
          const isLegalTarget = legalTargetMap.has(sq);
          const isHighlighted = highlightSquares.includes(sq);
          const isKingChecked =
            inCheckColor !== null && piece?.type === 'k' && piece?.color === inCheckColor;

          let bgHex = isLight ? '#EDD9B9' : '#9A6845';
          if (isLastMoveSquare) {
            bgHex = isLight ? '#F6E87F' : '#CBB14A';
          }
          if (isSelected) {
            bgHex = isLight ? '#F5DE6E' : '#BA9E38';
          }

          const coordColor = isLight ? '#7A5033' : '#EDD9B9';
          const showRank = col === 0;
          const showFile = row === 7;
          const rankLabel = sq[1];
          const fileLabel = sq[0];

          return (
            <button
              key={sq}
              type="button"
              onClick={() => handleSquareClick(sq)}
              aria-label={`Casilla ${sq}${piece ? `, ${piece.color === 'w' ? 'blanca' : 'negra'} ${piece.type}` : ''}`}
              style={{ backgroundColor: bgHex }}
              className="relative flex items-center justify-center p-0 border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D9AE4E] cursor-pointer"
            >
              {/* King in check indicator */}
              {isKingChecked && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(224,79,95,0.88) 10%, rgba(224,79,95,0.35) 62%, transparent 78%)',
                  }}
                />
              )}

              {/* Lesson target square highlight */}
              {isHighlighted && !isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0.5 rounded-sm border-2 border-[#4FB279] bg-[#4FB279]/20 pointer-events-none"
                />
              )}

              {/* Rank coordinate on left column */}
              {showRank && (
                <span
                  style={{ color: coordColor }}
                  className="absolute top-0.5 left-1 font-mono-chess text-[9px] sm:text-[10px] font-bold leading-none pointer-events-none"
                >
                  {rankLabel}
                </span>
              )}

              {/* File coordinate on bottom row */}
              {showFile && (
                <span
                  style={{ color: coordColor }}
                  className="absolute bottom-0.5 right-1 font-mono-chess text-[9px] sm:text-[10px] font-bold leading-none pointer-events-none"
                >
                  {fileLabel}
                </span>
              )}

              {/* Piece SVG */}
              {piece && (
                <div className="w-[84%] h-[84%] z-10 transition-transform duration-150">
                  <ChessPieceSvg type={piece.type} color={piece.color} />
                </div>
              )}

              {/* Legal target indicator */}
              {isLegalTarget && !piece && (
                <span
                  aria-hidden="true"
                  className="z-20 w-[28%] h-[28%] rounded-full bg-[#0E1311]/30 pointer-events-none"
                />
              )}
              {isLegalTarget && piece && (
                <span
                  aria-hidden="true"
                  className="z-20 absolute inset-[6%] rounded-full border-[3.5px] border-[#0E1311]/35 pointer-events-none"
                />
              )}

              {/* Analysis classification badge on destination square */}
              {moveBadge && moveBadge.square === sq && (
                <div className="absolute -top-0.5 -right-0.5 z-30 pointer-events-none">
                  <ClassificationBadge classification={moveBadge.classification} size="sm" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* SVG Hint / Best Move Arrow Overlay */}
      {arrowCoords && (
        <svg
          viewBox="0 0 800 800"
          className="absolute inset-0 w-full h-full pointer-events-none z-25"
          aria-hidden="true"
        >
          <defs>
            <marker
              id="gambito-arrowhead"
              markerWidth="4.5"
              markerHeight="4.5"
              refX="2.5"
              refY="2.25"
              orient="auto"
            >
              <polygon points="0 0, 4.5 2.25, 0 4.5" fill={arrowCoords.color} />
            </marker>
          </defs>
          <line
            x1={arrowCoords.x1}
            y1={arrowCoords.y1}
            x2={arrowCoords.x2}
            y2={arrowCoords.y2}
            stroke={arrowCoords.color}
            strokeWidth="18"
            strokeLinecap="round"
            opacity="0.86"
            markerEnd="url(#gambito-arrowhead)"
          />
        </svg>
      )}

      {/* Pawn Promotion Selector Modal */}
      {pendingPromotion && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Elegir pieza de promoción"
        >
          <div className="w-full max-w-xs rounded-2xl border border-[#33403A] bg-[#1E2723] p-4 shadow-2xl text-[#F3EFE6]">
            <p className="text-sm font-semibold text-center mb-3">
              Elige pieza para coronar
            </p>
            <div className="grid grid-cols-4 gap-2">
              {PROMOTION_PIECES.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => handleChoosePromotion(opt.type)}
                  className="flex flex-col items-center justify-center gap-1 min-h-[64px] rounded-xl bg-[#25302B] hover:bg-[#D9AE4E]/20 border border-[#33403A] hover:border-[#D9AE4E] p-2 transition cursor-pointer"
                >
                  <div className="w-9 h-9">
                    <ChessPieceSvg type={opt.type} color={pendingPromotion.color} />
                  </div>
                  <span className="text-[11px] font-medium">{opt.label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setPendingPromotion(null);
                setSelectedSquare(null);
              }}
              className="mt-3 w-full min-h-[40px] rounded-lg text-xs text-[#A7B3AC] hover:text-[#F3EFE6] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
