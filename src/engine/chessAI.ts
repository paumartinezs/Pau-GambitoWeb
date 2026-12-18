import { Color, Move, MoveClassification, PieceType, Square } from '../types/chess';
import {
  applyRawMove,
  generateLegalRawMoves,
  indexToSquare,
  isInCheck,
  makeMoveUci,
  parseFen,
  serializeFen,
  squareToIndex,
} from './chessEngine';

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (index 0 = a8, index 63 = h1)
const PAWN_PST = [
  0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5,  5, 10, 27, 27, 10,  5,  5,
  0,  0,  0, 24, 24,  0,  0,  0,
  5, -5,-10,  0,  0,-10, -5,  5,
  5, 10, 10,-22,-22, 10, 10,  5,
  0,  0,  0,  0,  0,  0,  0,  0,
];

const KNIGHT_PST = [
  -50,-40,-30,-30,-30,-30,-40,-50,
  -40,-20,  0,  0,  0,  0,-20,-40,
  -30,  0, 10, 15, 15, 10,  0,-30,
  -30,  5, 15, 20, 20, 15,  5,-30,
  -30,  0, 15, 20, 20, 15,  0,-30,
  -30,  5, 10, 15, 15, 10,  5,-30,
  -40,-20,  0,  5,  5,  0,-20,-40,
  -50,-40,-30,-30,-30,-30,-40,-50,
];

const BISHOP_PST = [
  -20,-10,-10,-10,-10,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  5, 10, 10,  5,  0,-10,
  -10,  5,  5, 10, 10,  5,  5,-10,
  -10,  0, 10, 10, 10, 10,  0,-10,
  -10, 10, 10, 10, 10, 10, 10,-10,
  -10,  5,  0,  0,  0,  0,  5,-10,
  -20,-10,-10,-10,-10,-10,-10,-20,
];

const ROOK_PST = [
  0,  0,  0,  0,  0,  0,  0,  0,
  5, 10, 10, 10, 10, 10, 10,  5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  0,  0,  0,  5,  5,  0,  0,  0,
];

const QUEEN_PST = [
  -20,-10,-10, -5, -5,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  5,  5,  5,  5,  0,-10,
  -5,  0,  5,  5,  5,  5,  0, -5,
  0,  0,  5,  5,  5,  5,  0, -5,
  -10,  5,  5,  5,  5,  5,  0,-10,
  -10,  0,  5,  0,  0,  0,  0,-10,
  -20,-10,-10, -5, -5,-10,-10,-20,
];

const KING_MID_PST = [
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -20,-30,-30,-40,-40,-30,-30,-20,
  -10,-20,-20,-20,-20,-20,-20,-10,
  20, 20,  0,  0,  0,  0, 20, 20,
  20, 30, 10,  0,  0, 10, 30, 20,
];

const KING_END_PST = [
  -50,-40,-30,-20,-20,-30,-40,-50,
  -30,-20,-10,  0,  0,-10,-20,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-30,  0,  0,  0,  0,-30,-30,
  -50,-30,-30,-30,-30,-30,-30,-50,
];

function getPstValue(type: PieceType, idx: number, isWhite: boolean, isEndgame: boolean): number {
  const row = Math.floor(idx / 8);
  const col = idx % 8;
  const tableIdx = isWhite ? idx : (7 - row) * 8 + col;
  switch (type) {
    case 'p':
      return PAWN_PST[tableIdx];
    case 'n':
      return KNIGHT_PST[tableIdx];
    case 'b':
      return BISHOP_PST[tableIdx];
    case 'r':
      return ROOK_PST[tableIdx];
    case 'q':
      return QUEEN_PST[tableIdx];
    case 'k':
      return isEndgame ? KING_END_PST[tableIdx] : KING_MID_PST[tableIdx];
  }
}

/**
 * Evaluates board position in centipawns from White's perspective (+ = White better).
 */
export function evaluateBoardWhiteCp(fen: string): number {
  const state = parseFen(fen);
  let nonKingMaterial = 0;
  for (let i = 0; i < 64; i++) {
    const p = state.board[i];
    if (p && p.type !== 'k' && p.type !== 'p') {
      nonKingMaterial += PIECE_VALUES[p.type];
    }
  }
  const isEndgame = nonKingMaterial <= 2600;

  let score = 0;
  let whiteBishops = 0;
  let blackBishops = 0;

  for (let i = 0; i < 64; i++) {
    const p = state.board[i];
    if (!p) continue;
    const isWhite = p.color === 'w';
    const val = PIECE_VALUES[p.type] + getPstValue(p.type, i, isWhite, isEndgame);
    score += isWhite ? val : -val;
    if (p.type === 'b') {
      if (isWhite) whiteBishops++;
      else blackBishops++;
    }
  }

  if (whiteBishops >= 2) score += 25;
  if (blackBishops >= 2) score -= 25;

  return score;
}

function scoreMoveOrder(
  piece: PieceType,
  captured?: PieceType,
  promotion?: PieceType,
  isCastle?: string,
): number {
  let s = 0;
  if (captured) s += 10 * PIECE_VALUES[captured] - PIECE_VALUES[piece];
  if (promotion) s += PIECE_VALUES[promotion];
  if (isCastle) s += 45;
  return s;
}

function minimax(
  fen: string,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean,
  plyFromRoot: number,
): number {
  const state = parseFen(fen);
  const legal = generateLegalRawMoves(state);

  if (legal.length === 0) {
    if (isInCheck(state, state.turn)) {
      return state.turn === 'w' ? -100000 + plyFromRoot : 100000 - plyFromRoot;
    }
    return 0; // Stalemate
  }

  if (depth === 0) {
    return evaluateBoardWhiteCp(fen);
  }

  legal.sort(
    (a, b) =>
      scoreMoveOrder(b.piece, b.captured, b.promotion, b.isCastle) -
      scoreMoveOrder(a.piece, a.captured, a.promotion, a.isCastle),
  );

  if (maximizingWhite) {
    let best = -Infinity;
    for (const m of legal) {
      const nextState = applyRawMove(state, m);
      const val = minimax(serializeFen(nextState), depth - 1, alpha, beta, false, plyFromRoot + 1);
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of legal) {
      const nextState = applyRawMove(state, m);
      const val = minimax(serializeFen(nextState), depth - 1, alpha, beta, true, plyFromRoot + 1);
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseBotMove(
  fen: string,
  searchDepth: number,
  noiseCp: number,
): { move: Move; evalCp: number } | null {
  const state = parseFen(fen);
  const legal = generateLegalRawMoves(state);
  if (legal.length === 0) return null;

  const isWhite = state.turn === 'w';
  legal.sort(
    (a, b) =>
      scoreMoveOrder(b.piece, b.captured, b.promotion, b.isCastle) -
      scoreMoveOrder(a.piece, a.captured, a.promotion, a.isCastle),
  );

  // Limit candidate width at higher depths for snappy responsiveness on mobile Safari
  const candidates =
    searchDepth >= 3 && legal.length > 26 ? legal.slice(0, 26) : legal;

  const scored: { uci: string; exactEval: number; noisyEval: number }[] = [];

  for (const m of candidates) {
    const nextState = applyRawMove(state, m);
    const nextFen = serializeFen(nextState);
    const exactEval = minimax(
      nextFen,
      Math.max(0, searchDepth - 1),
      -Infinity,
      Infinity,
      !isWhite,
      1,
    );
    const jitter = noiseCp > 0 ? (Math.random() * 2 - 1) * noiseCp : 0;
    const uci = `${indexToSquare(m.from)}${indexToSquare(m.to)}${m.promotion || ''}`;
    scored.push({
      uci,
      exactEval,
      noisyEval: exactEval + jitter,
    });
  }

  scored.sort((a, b) => (isWhite ? b.noisyEval - a.noisyEval : a.noisyEval - b.noisyEval));
  const chosen = scored[0];
  const applied = makeMoveUci(fen, chosen.uci);
  if (!applied) return null;

  return {
    move: applied.move,
    evalCp: chosen.exactEval,
  };
}

export function getBestMoveEvaluation(fen: string, depth = 2): { bestUci: string; evalCp: number } | null {
  const state = parseFen(fen);
  const legal = generateLegalRawMoves(state);
  if (legal.length === 0) return null;

  const isWhite = state.turn === 'w';
  let bestScore = isWhite ? -Infinity : Infinity;
  let bestUci = `${indexToSquare(legal[0].from)}${indexToSquare(legal[0].to)}${legal[0].promotion || ''}`;

  legal.sort(
    (a, b) =>
      scoreMoveOrder(b.piece, b.captured, b.promotion, b.isCastle) -
      scoreMoveOrder(a.piece, a.captured, a.promotion, a.isCastle),
  );

  for (const m of legal.slice(0, 28)) {
    const nextFen = serializeFen(applyRawMove(state, m));
    const val = minimax(nextFen, Math.max(0, depth - 1), -Infinity, Infinity, !isWhite, 1);
    if ((isWhite && val > bestScore) || (!isWhite && val < bestScore)) {
      bestScore = val;
      bestUci = `${indexToSquare(m.from)}${indexToSquare(m.to)}${m.promotion || ''}`;
    }
  }

  return { bestUci, evalCp: bestScore };
}

export function uciToFromTo(uci: string): { from: number; to: number } | null {
  if (uci.length < 4) return null;
  const from = squareToIndex(uci.slice(0, 2));
  const to = squareToIndex(uci.slice(2, 4));
  if (from < 0 || to < 0) return null;
  return { from, to };
}

export interface MoveEvaluationResult {
  classification: MoveClassification;
  evalAfterWhiteCp: number;
  evalLossCp: number;
  bestMoveUci: string;
  bestMoveSan: string;
  comment: string;
}

// Calcula la suma de material (sin rey) de un bando
function countSideMaterial(fen: string, color: Color): number {
  const state = parseFen(fen);
  let total = 0;
  for (let i = 0; i < 64; i++) {
    const p = state.board[i];
    if (p && p.color === color && p.type !== 'k') {
      total += PIECE_VALUES[p.type];
    }
  }
  return total;
}

// Detecta si el jugador dejó una pieza de valor sacrificada en una jugada casi óptima
function isMaterialSacrifice(fenBefore: string, fenAfter: string, playedMove: Move): boolean {
  if (playedMove.piece === 'p' || playedMove.piece === 'k') return false;
  const beforeMat = countSideMaterial(fenBefore, playedMove.color);
  const afterMat = countSideMaterial(fenAfter, playedMove.color);
  if (afterMat > beforeMat) return false;

  const stateAfter = parseFen(fenAfter);
  const oppLegal = generateLegalRawMoves(stateAfter);
  const destIdx = squareToIndex(playedMove.to);
  if (destIdx < 0) return false;

  const movedValue = PIECE_VALUES[playedMove.piece];
  const capturedValue = playedMove.captured ? PIECE_VALUES[playedMove.captured] : 0;

  // La casilla destino es atacada por el rival tras la jugada y el intercambio aparente favorece al rival
  const attackedByOpponent = oppLegal.some((m) => m.to === destIdx);
  return attackedByOpponent && movedValue > capturedValue + 100;
}

// Formatea centipeones para mostrar en los comentarios de jugada
function formatCpShort(cpWhite: number): string {
  if (Math.abs(cpWhite) >= 9000) {
    return cpWhite > 0 ? '+M' : '-M';
  }
  const pawns = cpWhite / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

/**
 * Clasifica una jugada usando la pérdida real de evaluación (centipeones)
 * entre la mejor jugada disponible y la jugada ejecutada (estilo chess.com).
 */
export function classifyMoveByEvalLoss(
  fenBefore: string,
  playedUci: string,
  depth = 2,
): MoveEvaluationResult | null {
  const stateBefore = parseFen(fenBefore);
  const moverColor = stateBefore.turn;
  const isWhite = moverColor === 'w';

  const bestResult = getBestMoveEvaluation(fenBefore, depth);
  const applied = makeMoveUci(fenBefore, playedUci);
  if (!bestResult || !applied) return null;

  const bestApplied = makeMoveUci(fenBefore, bestResult.bestUci);
  const bestMoveSan = bestApplied?.move.san || bestResult.bestUci;

  // Evaluamos la posición tras la jugada ejecutada usando la misma profundidad efectiva
  const nextState = parseFen(applied.fen);
  const nextLegal = generateLegalRawMoves(nextState);
  let evalAfterWhiteCp: number;
  if (nextLegal.length === 0) {
    evalAfterWhiteCp = isInCheck(nextState, nextState.turn)
      ? nextState.turn === 'w'
        ? -100000
        : 100000
      : 0;
  } else if (depth <= 1) {
    evalAfterWhiteCp = evaluateBoardWhiteCp(applied.fen);
  } else {
    evalAfterWhiteCp = minimax(
      applied.fen,
      Math.max(0, depth - 1),
      -Infinity,
      Infinity,
      nextState.turn === 'w',
      1,
    );
  }

  // Convertimos ambas evaluaciones al punto de vista del jugador que mueve
  const bestForMover = isWhite ? bestResult.evalCp : -bestResult.evalCp;
  const playedForMover = isWhite ? evalAfterWhiteCp : -evalAfterWhiteCp;
  const evalLossCp = Math.max(0, Math.round(bestForMover - playedForMover));

  let classification: MoveClassification;
  let comment: string;
  const isBestUci = playedUci.slice(0, 4) === bestResult.bestUci.slice(0, 4);
  const evalText = formatCpShort(evalAfterWhiteCp);

  if (Math.abs(evalAfterWhiteCp) >= 9000 && playedForMover > 0) {
    classification = 'BEST';
    comment = `Secuencia de mate forzada (${evalText}).`;
  } else if (
    evalLossCp <= 18 &&
    playedForMover >= -50 &&
    isMaterialSacrifice(fenBefore, applied.fen, applied.move)
  ) {
    classification = 'BRILLIANT';
    comment = `Sacrificio táctico sólido que mantiene la ventaja o la iniciativa (${evalText}).`;
  } else if (isBestUci || evalLossCp <= 12) {
    classification = 'BEST';
    comment = `Es la mejor continuación encontrada por el motor (${evalText}).`;
  } else if (evalLossCp <= 35) {
    classification = 'EXCELLENT';
    comment = `Muy buena jugada, cede apenas ${(evalLossCp / 100).toFixed(2)} peones frente a ${bestMoveSan}.`;
  } else if (evalLossCp <= 80) {
    classification = 'GOOD';
    comment = `Jugada razonable (${evalText}). ${bestMoveSan} era ligeramente más precisa.`;
  } else if (evalLossCp <= 165) {
    classification = 'INACCURACY';
    comment = `Imprecisión: pierde ${(evalLossCp / 100).toFixed(2)} peones. Mejor opción: ${bestMoveSan}.`;
  } else if (evalLossCp <= 310) {
    classification = 'MISTAKE';
    comment = `Error táctico o posicional (-${(evalLossCp / 100).toFixed(2)}). La alternativa fuerte era ${bestMoveSan}.`;
  } else if (evalLossCp >= 9000) {
    classification = 'BLUNDER';
    comment = `Error grave: permite jaque mate (${evalText}). Debiste considerar ${bestMoveSan}.`;
  } else {
    classification = 'BLUNDER';
    comment = `Error grave: deja escapar ${(evalLossCp / 100).toFixed(2)} peones (${evalText}). Debiste considerar ${bestMoveSan}.`;
  }

  return {
    classification,
    evalAfterWhiteCp,
    evalLossCp,
    bestMoveUci: bestResult.bestUci,
    bestMoveSan,
    comment,
  };
}

/**
 * Calcula la principal amenaza táctica del oponente si pudiera mover en la posición actual.
 */
export function getOpponentThreatArrow(
  fen: string,
  opponentColor: Color,
  depth = 2,
): { from: Square; to: Square; san: string } | null {
  const state = parseFen(fen);
  // Si el turno ya es del oponente, evaluamos su mejor jugada; si no, simulamos un "turno nulo" seguro
  const threatState =
    state.turn === opponentColor
      ? state
      : {
          ...state,
          turn: opponentColor,
          enPassant: '-',
        };

  // Si el rey del jugador activo quedara en jaque en el turno nulo, no calculamos amenaza artificial
  const activeColor: Color = opponentColor === 'w' ? 'b' : 'w';
  if (state.turn !== opponentColor && isInCheck(threatState, activeColor)) {
    return null;
  }

  const threatFen = serializeFen(threatState);
  const res = getBestMoveEvaluation(threatFen, depth);
  if (!res) return null;

  const applied = makeMoveUci(threatFen, res.bestUci);
  if (!applied) return null;

  // Solo mostramos flecha si la amenaza es real (captura, jaque o ganancia material clara)
  const evalBefore = evaluateBoardWhiteCp(threatFen);
  const evalAfter = evaluateBoardWhiteCp(applied.fen);
  const swing =
    opponentColor === 'w' ? evalAfter - evalBefore : evalBefore - evalAfter;
  const isSeriousThreat =
    Boolean(applied.move.captured) ||
    applied.move.san.includes('+') ||
    applied.move.san.includes('#') ||
    swing >= 90;

  if (!isSeriousThreat) return null;

  return {
    from: applied.move.from,
    to: applied.move.to,
    san: applied.move.san,
  };
}

