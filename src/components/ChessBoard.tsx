import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAppearance } from '../context/AppearanceContext';
import {
  getLegalMoves,
  indexToSquare,
  isInCheck,
  parseFen,
  squareToIndex,
} from '../engine/chessEngine';
import {
  BoardThemeColors,
  Color,
  Move,
  MoveClassification,
  PieceStyleId,
  PieceType,
  Square,
} from '../types/chess';
import { ChessPieceSvg } from './ChessPieceSvg';
import { ClassificationBadge } from './ClassificationBadge';

export interface BoardArrow {
  from: Square;
  to: Square;
  color?: string;
  dashed?: boolean;
  opacity?: number;
}

export interface PremoveRequest {
  from: Square;
  to: Square;
  promotion?: PieceType;
}

interface ChessBoardProps {
  fen: string;
  orientation?: Color;
  interactive?: boolean;
  allowedColor?: Color | 'both';
  lastMove?: { from: Square; to: Square } | null;
  hintArrow?: BoardArrow | null;
  extraArrows?: BoardArrow[];
  highlightSquares?: Square[];
  moveBadge?: { square: Square; classification: MoveClassification } | null;
  onMove?: (move: Move) => void;
  // Premove cuando el rival está pensando
  allowPremove?: boolean;
  premoveColor?: Color;
  queuedPremove?: PremoveRequest | null;
  onQueuePremove?: (pm: PremoveRequest | null) => void;
  // Anulaciones opcionales para vista previa en Apariencia
  overrideColors?: BoardThemeColors;
  overridePieceStyle?: PieceStyleId;
  overrideShowCoordinates?: boolean;
  overrideAnimate?: boolean;
  compact?: boolean;
}

const PROMOTION_PIECES: { type: PieceType; label: string }[] = [
  { type: 'q', label: 'Dama' },
  { type: 'r', label: 'Torre' },
  { type: 'b', label: 'Alfil' },
  { type: 'n', label: 'Caballo' },
];

const PIECE_NAMES_ES: Record<PieceType, string> = {
  p: 'peón',
  n: 'caballo',
  b: 'alfil',
  r: 'torre',
  q: 'dama',
  k: 'rey',
};

// Destinos geométricos orientativos para dibujar indicadores de premove sin bloquear por turno
function getPseudoPremoveTargets(fen: string, fromSq: Square, color: Color): Square[] {
  const state = parseFen(fen);
  const idx = squareToIndex(fromSq);
  if (idx < 0) return [];
  const piece = state.board[idx];
  if (!piece || piece.color !== color) return [];

  const r = Math.floor(idx / 8);
  const c = idx % 8;
  const targets: Square[] = [];

  const pushIfValid = (nr: number, nc: number) => {
    if (nr < 0 || nr > 7 || nc < 0 || nc > 7) return;
    const tIdx = nr * 8 + nc;
    const occupant = state.board[tIdx];
    if (occupant && occupant.color === color) return;
    targets.push(indexToSquare(tIdx));
  };

  if (piece.type === 'p') {
    const dir = color === 'w' ? -1 : 1;
    const startRank = color === 'w' ? 6 : 1;
    pushIfValid(r + dir, c);
    if (r === startRank) pushIfValid(r + 2 * dir, c);
    pushIfValid(r + dir, c - 1);
    pushIfValid(r + dir, c + 1);
  } else if (piece.type === 'n') {
    const jumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of jumps) pushIfValid(r + dr, c + dc);
  } else if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr !== 0 || dc !== 0) pushIfValid(r + dr, c + dc);
      }
    }
    if (c === 4 && (r === 7 || r === 0)) {
      pushIfValid(r, 6);
      pushIfValid(r, 2);
    }
  } else {
    const dirs: [number, number][] = [];
    if (piece.type === 'b' || piece.type === 'q') {
      dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    if (piece.type === 'r' || piece.type === 'q') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr <= 7 && nc >= 0 && nc <= 7) {
        const tIdx = nr * 8 + nc;
        const occ = state.board[tIdx];
        if (!occ || occ.color !== color) {
          targets.push(indexToSquare(tIdx));
        }
        if (occ) break;
        nr += dr;
        nc += dc;
      }
    }
  }

  return targets;
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  orientation = 'w',
  interactive = true,
  allowedColor = 'both',
  lastMove = null,
  hintArrow = null,
  extraArrows = [],
  highlightSquares = [],
  moveBadge = null,
  onMove,
  allowPremove = false,
  premoveColor = 'w',
  queuedPremove = null,
  onQueuePremove,
  overrideColors,
  overridePieceStyle,
  overrideShowCoordinates,
  overrideAnimate,
  compact = false,
}) => {
  const { settings, boardColors } = useAppearance();
  const colors = overrideColors || boardColors;
  const pieceStyle = overridePieceStyle || settings.pieceStyle;
  const showCoords =
    overrideShowCoordinates !== undefined ? overrideShowCoordinates : settings.showCoordinates;
  const animationsEnabled =
    overrideAnimate !== undefined ? overrideAnimate : settings.pieceAnimations;

  const boardRef = useRef<HTMLDivElement | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
    color: Color;
    candidates: Move[];
  } | null>(null);

  // Flechas y casillas resaltadas por el usuario (clic derecho estilo Lichess / pulsación larga táctil)
  const [userArrows, setUserArrows] = useState<{ from: Square; to: Square; color: string }[]>([]);
  const [userHighlights, setUserHighlights] = useState<Square[]>([]);
  const [dragArrow, setDragArrow] = useState<{ from: Square; to: Square } | null>(null);

  const rightDragOriginRef = useRef<Square | null>(null);
  const touchHoldTimerRef = useRef<number | null>(null);
  const touchDrawingRef = useRef(false);
  const touchOriginRef = useRef<Square | null>(null);
  const touchMovedRef = useRef(false);
  const skipNextClickRef = useRef(false);

  // Estado de animación deslizante de pieza (compositor-only transform)
  const [slideAnim, setSlideAnim] = useState<{
    toSq: Square;
    dxPx: number;
    dyPx: number;
    active: boolean;
    key: string;
  } | null>(null);
  const prevLastMoveKeyRef = useRef<string | null>(null);

  const state = useMemo(() => parseFen(fen), [fen]);
  const allLegalMoves = useMemo(() => (interactive ? getLegalMoves(fen) : []), [fen, interactive]);

  const inCheckColor = useMemo(() => {
    if (isInCheck(state, state.turn)) return state.turn;
    return null;
  }, [state]);

  const isPremoveMode = allowPremove && !interactive;

  // Destinos válidos según si estamos moviendo en turno o preparando premove
  const legalMovesForSelected = useMemo(() => {
    if (!selectedSquare || !interactive) return [];
    return allLegalMoves.filter((m) => m.from === selectedSquare);
  }, [allLegalMoves, selectedSquare, interactive]);

  const legalTargetMap = useMemo(() => {
    const map = new Map<Square, Move[]>();
    for (const m of legalMovesForSelected) {
      const existing = map.get(m.to) || [];
      existing.push(m);
      map.set(m.to, existing);
    }
    return map;
  }, [legalMovesForSelected]);

  const premoveTargets = useMemo(() => {
    if (!isPremoveMode || !selectedSquare) return new Set<Square>();
    return new Set(getPseudoPremoveTargets(fen, selectedSquare, premoveColor));
  }, [isPremoveMode, selectedSquare, fen, premoveColor]);

  // Limpiar selección cuando cambia el turno o termina la partida
  useEffect(() => {
    if (!interactive && !isPremoveMode) {
      setSelectedSquare(null);
    }
  }, [interactive, isPremoveMode]);

  // Escape limpia flechas, casillas resaltadas, selección y premove
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setUserArrows([]);
        setUserHighlights([]);
        setDragArrow(null);
        setSelectedSquare(null);
        setPendingPromotion(null);
        if (queuedPremove && onQueuePremove) {
          onQueuePremove(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [queuedPremove, onQueuePremove]);

  // Animación deslizante al cambiar la última jugada
  useEffect(() => {
    if (!lastMove) {
      prevLastMoveKeyRef.current = null;
      setSlideAnim(null);
      return;
    }

    const moveKey = `${fen}|${lastMove.from}-${lastMove.to}`;
    if (prevLastMoveKeyRef.current === moveKey) return;
    prevLastMoveKeyRef.current = moveKey;

    if (!animationsEnabled) {
      setSlideAnim(null);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setSlideAnim(null);
      return;
    }

    const fromIdx = squareToIndex(lastMove.from);
    const toIdx = squareToIndex(lastMove.to);
    if (fromIdx < 0 || toIdx < 0) return;

    const fromRow = orientation === 'w' ? Math.floor(fromIdx / 8) : 7 - Math.floor(fromIdx / 8);
    const fromCol = orientation === 'w' ? fromIdx % 8 : 7 - (fromIdx % 8);
    const toRow = orientation === 'w' ? Math.floor(toIdx / 8) : 7 - Math.floor(toIdx / 8);
    const toCol = orientation === 'w' ? toIdx % 8 : 7 - (toIdx % 8);

    const dxPct = (fromCol - toCol) * 100;
    const dyPct = (fromRow - toRow) * 100;

    setSlideAnim({
      toSq: lastMove.to,
      dxPx: dxPct,
      dyPx: dyPct,
      active: false,
      key: moveKey,
    });

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setSlideAnim((curr) =>
          curr && curr.key === moveKey ? { ...curr, active: true } : curr,
        );
      });
    });

    const timer = window.setTimeout(() => {
      setSlideAnim((curr) => (curr && curr.key === moveKey ? null : curr));
    }, 220);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [fen, lastMove, orientation, animationsEnabled]);

  const canSelectPiece = (pieceColor: Color) => {
    if (interactive) {
      if (pieceColor !== state.turn) return false;
      if (allowedColor === 'both') return true;
      return pieceColor === allowedColor;
    }
    if (isPremoveMode) {
      return pieceColor === premoveColor;
    }
    return false;
  };

  // Convierte coordenadas de puntero en la casilla bajo el dedo/ratón
  const getSquareFromPoint = useCallback(
    (clientX: number, clientY: number): Square | null => {
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return null;
      const relX = (clientX - rect.left) / rect.width;
      const relY = (clientY - rect.top) / rect.height;
      if (relX < 0 || relX > 1 || relY < 0 || relY > 1) return null;
      const vCol = Math.min(7, Math.max(0, Math.floor(relX * 8)));
      const vRow = Math.min(7, Math.max(0, Math.floor(relY * 8)));
      const bRow = orientation === 'w' ? vRow : 7 - vRow;
      const bCol = orientation === 'w' ? vCol : 7 - vCol;
      return indexToSquare(bRow * 8 + bCol);
    },
    [orientation],
  );

  // Alterna o limpia una flecha dibujada por el usuario
  const toggleUserArrow = (from: Square, to: Square) => {
    setUserArrows((prev) => {
      const exists = prev.some((a) => a.from === from && a.to === to);
      if (exists) return prev.filter((a) => !(a.from === from && a.to === to));
      return [...prev, { from, to, color: '#1BACA6' }];
    });
  };

  const toggleUserHighlight = (sq: Square) => {
    setUserHighlights((prev) =>
      prev.includes(sq) ? prev.filter((s) => s !== sq) : [...prev, sq],
    );
  };

  // Manejadores de clic derecho (flechas y resaltado estilo Lichess)
  const handleMouseDown = (e: React.MouseEvent, sq: Square) => {
    if (e.button === 2) {
      e.preventDefault();
      rightDragOriginRef.current = sq;
      setDragArrow({ from: sq, to: sq });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!rightDragOriginRef.current) return;
    const overSq = getSquareFromPoint(e.clientX, e.clientY);
    if (overSq) {
      setDragArrow({ from: rightDragOriginRef.current, to: overSq });
    }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (e.button !== 2 || !rightDragOriginRef.current) return;
    e.preventDefault();
    const origin = rightDragOriginRef.current;
    const target = getSquareFromPoint(e.clientX, e.clientY) || origin;
    rightDragOriginRef.current = null;
    setDragArrow(null);

    if (origin === target) {
      // Clic derecho simple: si había premove y hacemos clic derecho, lo cancela; si no, resalta la casilla
      if (queuedPremove && onQueuePremove && (origin === queuedPremove.from || origin === queuedPremove.to)) {
        onQueuePremove(null);
      } else {
        toggleUserHighlight(origin);
      }
    } else {
      toggleUserArrow(origin, target);
    }
  };

  // Manejadores táctiles: pulsación larga (~420ms) para dibujar flecha o resaltar en móvil/tablet
  const clearTouchTimer = () => {
    if (touchHoldTimerRef.current !== null) {
      window.clearTimeout(touchHoldTimerRef.current);
      touchHoldTimerRef.current = null;
    }
  };

  const handleTouchStart = (e: React.TouchEvent, sq: Square) => {
    if (e.touches.length !== 1) return;
    clearTouchTimer();
    touchMovedRef.current = false;
    touchDrawingRef.current = false;
    touchOriginRef.current = sq;

    touchHoldTimerRef.current = window.setTimeout(() => {
      if (!touchMovedRef.current) {
        touchDrawingRef.current = true;
        setDragArrow({ from: sq, to: sq });
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(15);
        }
      }
    }, 420);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    const sq = getSquareFromPoint(touch.clientX, touch.clientY);
    if (!sq) return;

    if (sq !== touchOriginRef.current) {
      touchMovedRef.current = true;
    }

    if (touchDrawingRef.current && touchOriginRef.current) {
      setDragArrow({ from: touchOriginRef.current, to: sq });
    } else if (touchMovedRef.current) {
      clearTouchTimer();
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    clearTouchTimer();
    if (!touchDrawingRef.current || !touchOriginRef.current) {
      touchOriginRef.current = null;
      return;
    }

    skipNextClickRef.current = true;
    const origin = touchOriginRef.current;
    const touch = e.changedTouches[0];
    const target = touch ? getSquareFromPoint(touch.clientX, touch.clientY) || origin : origin;
    touchDrawingRef.current = false;
    touchOriginRef.current = null;
    setDragArrow(null);

    if (origin === target) {
      toggleUserHighlight(origin);
    } else {
      toggleUserArrow(origin, target);
    }
  };

  const handleSquareClick = (sq: Square) => {
    if (skipNextClickRef.current) {
      skipNextClickRef.current = false;
      return;
    }

    // Clic izquierdo normal limpia flechas y resaltados manuales
    if (userArrows.length > 0 || userHighlights.length > 0) {
      setUserArrows([]);
      setUserHighlights([]);
    }

    if (!interactive && !isPremoveMode) return;

    // Flujo de premove mientras el bot piensa
    if (isPremoveMode) {
      if (selectedSquare && premoveTargets.has(sq)) {
        const piece = state.board[squareToIndex(selectedSquare)];
        const destRow = Math.floor(squareToIndex(sq) / 8);
        const isPromo =
          piece?.type === 'p' &&
          ((premoveColor === 'w' && destRow === 0) ||
            (premoveColor === 'b' && destRow === 7));
        onQueuePremove?.({
          from: selectedSquare,
          to: sq,
          promotion: isPromo ? 'q' : undefined,
        });
        setSelectedSquare(null);
        return;
      }

      if (selectedSquare === sq) {
        setSelectedSquare(null);
        return;
      }

      const piece = state.board[squareToIndex(sq)];
      if (piece && canSelectPiece(piece.color)) {
        setSelectedSquare(sq);
        return;
      }

      // Clic en casilla vacía cancela el premove en cola
      setSelectedSquare(null);
      if (queuedPremove && onQueuePremove) {
        onQueuePremove(null);
      }
      return;
    }

    // 1. Si hay una casilla seleccionada y el destino es legal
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

    // 2. Deseleccionar si pulsa la misma casilla
    if (selectedSquare === sq) {
      setSelectedSquare(null);
      return;
    }

    // 3. Seleccionar pieza propia si corresponde al turno
    const idx = squareToIndex(sq);
    const piece = idx >= 0 ? state.board[idx] : null;
    if (piece && canSelectPiece(piece.color)) {
      setSelectedSquare(sq);
      return;
    }

    setSelectedSquare(null);
  };

  // Navegación accesible con teclado entre casillas (flechas direccionales)
  const handleSquareKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, row: number, col: number) => {
    let targetRow = row;
    let targetCol = col;
    if (e.key === 'ArrowUp') targetRow = Math.max(0, row - 1);
    else if (e.key === 'ArrowDown') targetRow = Math.min(7, row + 1);
    else if (e.key === 'ArrowLeft') targetCol = Math.max(0, col - 1);
    else if (e.key === 'ArrowRight') targetCol = Math.min(7, col + 1);
    else return;

    e.preventDefault();
    const bRow = orientation === 'w' ? targetRow : 7 - targetRow;
    const bCol = orientation === 'w' ? targetCol : 7 - targetCol;
    const targetSq = indexToSquare(bRow * 8 + bCol);
    const el = boardRef.current?.querySelector<HTMLButtonElement>(`[data-square="${targetSq}"]`);
    el?.focus();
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

  const getVisualCenter = useCallback(
    (sq: Square): { x: number; y: number } | null => {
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
    },
    [orientation],
  );

  // Pieza fantasma para el indicador visual de premove
  const premoveGhostPiece = useMemo(() => {
    if (!queuedPremove) return null;
    const fromIdx = squareToIndex(queuedPremove.from);
    if (fromIdx < 0) return null;
    return state.board[fromIdx];
  }, [queuedPremove, state.board]);

  // Combinamos todas las flechas visibles en una sola capa SVG
  const renderedArrows = useMemo(() => {
    const list: {
      id: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      color: string;
      dashed?: boolean;
      opacity: number;
    }[] = [];

    const pushArrow = (arrow: BoardArrow, id: string) => {
      if (arrow.from === arrow.to) return;
      const fromC = getVisualCenter(arrow.from);
      const toC = getVisualCenter(arrow.to);
      if (!fromC || !toC) return;
      const dx = toC.x - fromC.x;
      const dy = toC.y - fromC.y;
      const len = Math.hypot(dx, dy) || 1;
      const shorten = 22;
      list.push({
        id,
        x1: fromC.x,
        y1: fromC.y,
        x2: toC.x - (dx / len) * shorten,
        y2: toC.y - (dy / len) * shorten,
        color: arrow.color || '#81B64C',
        dashed: arrow.dashed,
        opacity: arrow.opacity ?? 0.85,
      });
    };

    extraArrows.forEach((a, i) => pushArrow(a, `extra-${i}`));
    if (hintArrow) pushArrow(hintArrow, 'hint');
    if (queuedPremove) {
      pushArrow(
        {
          from: queuedPremove.from,
          to: queuedPremove.to,
          color: '#E55C4B',
          dashed: true,
          opacity: 0.9,
        },
        'premove',
      );
    }
    userArrows.forEach((a, i) =>
      pushArrow({ ...a, opacity: 0.82 }, `user-${i}`),
    );
    if (dragArrow && dragArrow.from !== dragArrow.to) {
      pushArrow(
        { from: dragArrow.from, to: dragArrow.to, color: '#1BACA6', opacity: 0.72 },
        'drag-preview',
      );
    }

    return list;
  }, [extraArrows, hintArrow, queuedPremove, userArrows, dragArrow, getVisualCenter]);

  return (
    <div
      ref={boardRef}
      role="grid"
      aria-label="Tablero de ajedrez"
      onContextMenu={(e) => e.preventDefault()}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => {
        if (rightDragOriginRef.current) {
          rightDragOriginRef.current = null;
          setDragArrow(null);
        }
      }}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={() => {
        clearTouchTimer();
        touchDrawingRef.current = false;
        touchOriginRef.current = null;
        setDragArrow(null);
      }}
      className={`relative w-full aspect-square select-none chessboard-surface ${
        compact ? 'rounded-md' : 'rounded-lg'
      } overflow-hidden shadow-[0_8px_28px_rgba(0,0,0,0.28)] ring-1 ring-black/25`}
    >
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
        {displaySquares.map(({ idx, sq, row, col }) => {
          const boardRow = Math.floor(idx / 8);
          const boardCol = idx % 8;
          const isLight = (boardRow + boardCol) % 2 === 0;
          const piece = state.board[idx];
          const isSelected = selectedSquare === sq;
          const isLastMoveSquare = lastMove && (lastMove.from === sq || lastMove.to === sq);
          const isLegalTarget = interactive && legalTargetMap.has(sq);
          const isPremoveTarget = isPremoveMode && premoveTargets.has(sq);
          const isQueuedFrom = queuedPremove?.from === sq;
          const isQueuedTo = queuedPremove?.to === sq;
          const isLessonHighlight = highlightSquares.includes(sq);
          const isUserHighlight = userHighlights.includes(sq);
          const isKingChecked =
            inCheckColor !== null && piece?.type === 'k' && piece?.color === inCheckColor;

          let bgHex = isLight ? colors.light : colors.dark;
          if (isLastMoveSquare) {
            bgHex = isLight ? colors.lastLight : colors.lastDark;
          }
          if (isSelected) {
            bgHex = isLight ? colors.selectedLight : colors.selectedDark;
          }

          const coordColor = isLight ? colors.coordOnLight : colors.coordOnDark;
          const showRank = showCoords && col === 0;
          const showFile = showCoords && row === 7;

          const isSlidingHere = slideAnim && slideAnim.toSq === sq;
          const pieceTransformStyle: React.CSSProperties | undefined = isSlidingHere
            ? {
                transform: slideAnim.active
                  ? 'translate3d(0%, 0%, 0)'
                  : `translate3d(${slideAnim.dxPx}%, ${slideAnim.dyPx}%, 0)`,
                transition: slideAnim.active
                  ? 'transform 185ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'none',
                zIndex: 24,
              }
            : undefined;

          const ariaLabel = piece
            ? `Casilla ${sq}, ${PIECE_NAMES_ES[piece.type]} ${piece.color === 'w' ? 'blanco' : 'negro'}`
            : `Casilla ${sq}`;

          return (
            <button
              key={sq}
              type="button"
              data-square={sq}
              role="gridcell"
              onClick={() => handleSquareClick(sq)}
              onMouseDown={(e) => handleMouseDown(e, sq)}
              onTouchStart={(e) => handleTouchStart(e, sq)}
              onKeyDown={(e) => handleSquareKeyDown(e, row, col)}
              aria-label={ariaLabel}
              style={{ backgroundColor: bgHex }}
              className="relative flex items-center justify-center p-0 border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4A90E2] cursor-pointer"
            >
              {/* Resaltado de premove en cola */}
              {(isQueuedFrom || isQueuedTo) && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundColor: isQueuedFrom
                      ? 'rgba(229, 92, 75, 0.38)'
                      : 'rgba(229, 92, 75, 0.48)',
                  }}
                />
              )}

              {/* Resaltado de casilla por clic derecho (Lichess) */}
              {isUserHighlight && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{ backgroundColor: 'rgba(27, 172, 166, 0.46)' }}
                />
              )}

              {/* Indicador de jaque sobre el rey */}
              {isKingChecked && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(250,65,45,0.92) 8%, rgba(250,65,45,0.38) 62%, transparent 80%)',
                  }}
                />
              )}

              {/* Resaltado de casilla objetivo de lección o asistencia */}
              {isLessonHighlight && !isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0.5 rounded-[3px] border-2 border-[#81B64C] bg-[#81B64C]/22 pointer-events-none"
                />
              )}

              {/* Coordenada de fila */}
              {showRank && (
                <span
                  style={{ color: coordColor }}
                  className={`absolute top-0.5 left-1 font-mono-chess ${
                    compact ? 'text-[8px]' : 'text-[9px] sm:text-[10px]'
                  } font-bold leading-none pointer-events-none`}
                >
                  {sq[1]}
                </span>
              )}

              {/* Coordenada de columna */}
              {showFile && (
                <span
                  style={{ color: coordColor }}
                  className={`absolute bottom-0.5 right-1 font-mono-chess ${
                    compact ? 'text-[8px]' : 'text-[9px] sm:text-[10px]'
                  } font-bold leading-none pointer-events-none`}
                >
                  {sq[0]}
                </span>
              )}

              {/* Pieza SVG (con animación de deslizamiento compositor-only y atenuación si se está premoviendo) */}
              {piece && (
                <div
                  style={pieceTransformStyle}
                  className={`w-[86%] h-[86%] z-10 pointer-events-none ${
                    isQueuedFrom ? 'opacity-45' : ''
                  }`}
                >
                  <ChessPieceSvg
                    type={piece.type}
                    color={piece.color}
                    styleVariant={pieceStyle}
                  />
                </div>
              )}

              {/* Pieza fantasma de destino para premove */}
              {isQueuedTo && premoveGhostPiece && (
                <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none opacity-65">
                  <div className="w-[84%] h-[84%]">
                    <ChessPieceSvg
                      type={queuedPremove?.promotion || premoveGhostPiece.type}
                      color={premoveGhostPiece.color}
                      styleVariant={pieceStyle}
                    />
                  </div>
                </div>
              )}

              {/* Indicador de destino legal */}
              {(isLegalTarget || isPremoveTarget) && !piece && (
                <span
                  aria-hidden="true"
                  className={`z-20 w-[28%] h-[28%] rounded-full pointer-events-none ${
                    isPremoveTarget ? 'bg-[#E55C4B]/45' : 'bg-black/22'
                  }`}
                />
              )}
              {(isLegalTarget || isPremoveTarget) && piece && (
                <span
                  aria-hidden="true"
                  className={`z-20 absolute inset-[5%] rounded-full border-[3.5px] pointer-events-none ${
                    isPremoveTarget ? 'border-[#E55C4B]/55' : 'border-black/25'
                  }`}
                />
              )}

              {/* Insignia de clasificación sobre casilla de destino */}
              {moveBadge && moveBadge.square === sq && !compact && (
                <div className="absolute -top-0.5 -right-0.5 z-30 pointer-events-none">
                  <ClassificationBadge classification={moveBadge.classification} size="sm" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Capa SVG de flechas (pista, amenaza, premove y dibujo con clic derecho / pulsación larga) */}
      {renderedArrows.length > 0 && (
        <svg
          viewBox="0 0 800 800"
          className="absolute inset-0 w-full h-full pointer-events-none z-25"
          aria-hidden="true"
        >
          <defs>
            {renderedArrows.map((ar) => (
              <marker
                key={`marker-${ar.id}`}
                id={`gambito-arrow-${ar.id}`}
                markerWidth="4.2"
                markerHeight="4.2"
                refX="2.4"
                refY="2.1"
                orient="auto"
              >
                <polygon points="0 0, 4.2 2.1, 0 4.2" fill={ar.color} />
              </marker>
            ))}
          </defs>
          {renderedArrows.map((ar) => (
            <line
              key={ar.id}
              x1={ar.x1}
              y1={ar.y1}
              x2={ar.x2}
              y2={ar.y2}
              stroke={ar.color}
              strokeWidth={ar.dashed ? '14' : '17'}
              strokeDasharray={ar.dashed ? '26 18' : undefined}
              strokeLinecap="round"
              opacity={ar.opacity}
              markerEnd={`url(#gambito-arrow-${ar.id})`}
            />
          ))}
        </svg>
      )}

      {/* Selector modal de coronación */}
      {pendingPromotion && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Elegir pieza de promoción"
        >
          <div className="w-full max-w-xs rounded-lg border border-[#3D3B37] bg-[#262522] p-4 shadow-2xl text-[#F1F0EC]">
            <p className="text-sm font-semibold text-center mb-3">
              Elige pieza para coronar
            </p>
            <div className="grid grid-cols-4 gap-2">
              {PROMOTION_PIECES.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => handleChoosePromotion(opt.type)}
                  className="g-btn-press flex flex-col items-center justify-center gap-1 min-h-[64px] rounded-md bg-[#302E2B] hover:bg-[#81B64C]/25 border border-[#3D3B37] hover:border-[#81B64C] p-2 cursor-pointer"
                >
                  <div className="w-9 h-9">
                    <ChessPieceSvg
                      type={opt.type}
                      color={pendingPromotion.color}
                      styleVariant={pieceStyle}
                    />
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
              className="mt-3 w-full min-h-[40px] rounded-md text-xs text-[#A3A199] hover:text-[#F1F0EC] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
