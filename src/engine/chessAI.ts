import { Move, PieceType } from '../types/chess';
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
