import { Color, Move, Piece, PieceType, Square } from '../types/chess';

export const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export interface CastlingRights {
  K: boolean;
  Q: boolean;
  k: boolean;
  q: boolean;
}

export interface InternalState {
  board: (Piece | null)[]; // 64 squares: index = row * 8 + col (row 0 = rank 8, row 7 = rank 1)
  turn: Color;
  castling: CastlingRights;
  epSquare: number | null;
  halfmove: number;
  fullmove: number;
}

export function squareToIndex(sq: Square): number {
  if (!sq || sq.length !== 2) return -1;
  const col = sq.charCodeAt(0) - 97;
  const rank = Number(sq[1]);
  if (col < 0 || col > 7 || rank < 1 || rank > 8 || Number.isNaN(rank)) return -1;
  const row = 8 - rank;
  return row * 8 + col;
}

export function indexToSquare(idx: number): Square {
  const row = Math.floor(idx / 8);
  const col = idx % 8;
  return `${FILES[col]}${8 - row}`;
}

export function parseFen(fen: string): InternalState {
  const parts = fen.trim().split(/\s+/);
  const boardPart = parts[0] || INITIAL_FEN.split(' ')[0];
  const turn: Color = parts[1] === 'b' ? 'b' : 'w';
  const castlingStr = parts[2] ?? '-';
  const epStr = parts[3] ?? '-';
  const halfmove = Math.max(0, parseInt(parts[4] || '0', 10) || 0);
  const fullmove = Math.max(1, parseInt(parts[5] || '1', 10) || 1);

  const board: (Piece | null)[] = new Array(64).fill(null);
  const rows = boardPart.split('/');
  for (let r = 0; r < 8 && r < rows.length; r++) {
    let c = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        c += Number(ch);
      } else {
        const lower = ch.toLowerCase() as PieceType;
        if ('pnbrqk'.includes(lower) && c < 8) {
          board[r * 8 + c] = {
            type: lower,
            color: ch === ch.toUpperCase() ? 'w' : 'b',
          };
          c++;
        }
      }
    }
  }

  const epIdx = epStr !== '-' ? squareToIndex(epStr) : -1;

  return {
    board,
    turn,
    castling: {
      K: castlingStr.includes('K'),
      Q: castlingStr.includes('Q'),
      k: castlingStr.includes('k'),
      q: castlingStr.includes('q'),
    },
    epSquare: epIdx >= 0 ? epIdx : null,
    halfmove,
    fullmove,
  };
}

export function serializeFen(state: InternalState): string {
  let boardStr = '';
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const p = state.board[r * 8 + c];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          boardStr += String(empty);
          empty = 0;
        }
        boardStr += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
    }
    if (empty > 0) boardStr += String(empty);
    if (r < 7) boardStr += '/';
  }

  let castlingStr = '';
  if (state.castling.K) castlingStr += 'K';
  if (state.castling.Q) castlingStr += 'Q';
  if (state.castling.k) castlingStr += 'k';
  if (state.castling.q) castlingStr += 'q';
  if (!castlingStr) castlingStr = '-';

  const epStr = state.epSquare !== null ? indexToSquare(state.epSquare) : '-';

  return `${boardStr} ${state.turn} ${castlingStr} ${epStr} ${state.halfmove} ${state.fullmove}`;
}

export function cloneState(state: InternalState): InternalState {
  return {
    board: state.board.map((p) => (p ? { ...p } : null)),
    turn: state.turn,
    castling: { ...state.castling },
    epSquare: state.epSquare,
    halfmove: state.halfmove,
    fullmove: state.fullmove,
  };
}

interface RawMove {
  from: number;
  to: number;
  piece: PieceType;
  color: Color;
  captured?: PieceType;
  promotion?: PieceType;
  isEnPassant?: boolean;
  isCastle?: 'K' | 'Q' | 'k' | 'q';
}

export function isSquareAttacked(state: InternalState, sqIdx: number, byColor: Color): boolean {
  const row = Math.floor(sqIdx / 8);
  const col = sqIdx % 8;
  const board = state.board;

  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1; // white pawns attack upwards (from row+1 to row)
  const pr = row + pawnDir;
  if (pr >= 0 && pr < 8) {
    for (const dc of [-1, 1]) {
      const pc = col + dc;
      if (pc >= 0 && pc < 8) {
        const p = board[pr * 8 + pc];
        if (p && p.color === byColor && p.type === 'p') return true;
      }
    }
  }

  // Knight attacks
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightOffsets) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = row + dr;
      const kc = col + dc;
      if (kr >= 0 && kr < 8 && kc >= 0 && kc < 8) {
        const p = board[kr * 8 + kc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // Orthogonal (rook / queen)
  const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of orthoDirs) {
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Diagonal (bishop / queen)
  const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagDirs) {
    let r = row + dr;
    let c = col + dc;
    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
      const p = board[r * 8 + c];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function findKingIndex(state: InternalState, color: Color): number {
  for (let i = 0; i < 64; i++) {
    const p = state.board[i];
    if (p && p.color === color && p.type === 'k') return i;
  }
  return -1;
}

export function isInCheck(state: InternalState, color: Color = state.turn): boolean {
  const kIdx = findKingIndex(state, color);
  if (kIdx < 0) return false;
  return isSquareAttacked(state, kIdx, color === 'w' ? 'b' : 'w');
}

export function applyRawMove(state: InternalState, move: RawMove): InternalState {
  const next = cloneState(state);
  const { from, to, piece, color, promotion, isEnPassant, isCastle } = move;

  next.board[from] = null;
  next.board[to] = { type: promotion || piece, color };

  if (isEnPassant) {
    const epVictimRow = color === 'w' ? Math.floor(to / 8) + 1 : Math.floor(to / 8) - 1;
    next.board[epVictimRow * 8 + (to % 8)] = null;
  }

  if (isCastle) {
    if (isCastle === 'K') {
      next.board[63] = null;
      next.board[61] = { type: 'r', color: 'w' };
    } else if (isCastle === 'Q') {
      next.board[56] = null;
      next.board[59] = { type: 'r', color: 'w' };
    } else if (isCastle === 'k') {
      next.board[7] = null;
      next.board[5] = { type: 'r', color: 'b' };
    } else if (isCastle === 'q') {
      next.board[0] = null;
      next.board[3] = { type: 'r', color: 'b' };
    }
  }

  // Update castling rights
  if (piece === 'k') {
    if (color === 'w') {
      next.castling.K = false;
      next.castling.Q = false;
    } else {
      next.castling.k = false;
      next.castling.q = false;
    }
  }
  if (from === 63 || to === 63) next.castling.K = false;
  if (from === 56 || to === 56) next.castling.Q = false;
  if (from === 7 || to === 7) next.castling.k = false;
  if (from === 0 || to === 0) next.castling.q = false;

  // Update en passant square
  if (piece === 'p' && Math.abs(Math.floor(to / 8) - Math.floor(from / 8)) === 2) {
    const midRow = (Math.floor(from / 8) + Math.floor(to / 8)) / 2;
    next.epSquare = midRow * 8 + (from % 8);
  } else {
    next.epSquare = null;
  }

  // Halfmove & fullmove
  if (piece === 'p' || move.captured) {
    next.halfmove = 0;
  } else {
    next.halfmove += 1;
  }
  if (color === 'b') {
    next.fullmove += 1;
  }
  next.turn = color === 'w' ? 'b' : 'w';
  return next;
}

function generatePseudoLegalMoves(state: InternalState): RawMove[] {
  const moves: RawMove[] = [];
  const turn = state.turn;
  const opp: Color = turn === 'w' ? 'b' : 'w';
  const board = state.board;

  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p || p.color !== turn) continue;
    const row = Math.floor(i / 8);
    const col = i % 8;

    if (p.type === 'p') {
      const dir = turn === 'w' ? -1 : 1;
      const startRow = turn === 'w' ? 6 : 1;
      const promoRow = turn === 'w' ? 0 : 7;

      const oneStep = (row + dir) * 8 + col;
      if (row + dir >= 0 && row + dir < 8 && !board[oneStep]) {
        if (row + dir === promoRow) {
          for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
            moves.push({ from: i, to: oneStep, piece: 'p', color: turn, promotion: promo });
          }
        } else {
          moves.push({ from: i, to: oneStep, piece: 'p', color: turn });
          if (row === startRow) {
            const twoStep = (row + dir * 2) * 8 + col;
            if (!board[twoStep]) {
              moves.push({ from: i, to: twoStep, piece: 'p', color: turn });
            }
          }
        }
      }

      for (const dc of [-1, 1]) {
        const nc = col + dc;
        const nr = row + dir;
        if (nc >= 0 && nc < 8 && nr >= 0 && nr < 8) {
          const targetIdx = nr * 8 + nc;
          const target = board[targetIdx];
          if (target && target.color === opp) {
            if (nr === promoRow) {
              for (const promo of ['q', 'r', 'b', 'n'] as PieceType[]) {
                moves.push({
                  from: i,
                  to: targetIdx,
                  piece: 'p',
                  color: turn,
                  captured: target.type,
                  promotion: promo,
                });
              }
            } else {
              moves.push({
                from: i,
                to: targetIdx,
                piece: 'p',
                color: turn,
                captured: target.type,
              });
            }
          } else if (state.epSquare === targetIdx) {
            moves.push({
              from: i,
              to: targetIdx,
              piece: 'p',
              color: turn,
              captured: 'p',
              isEnPassant: true,
            });
          }
        }
      }
    } else if (p.type === 'n') {
      const offsets = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [dr, dc] of offsets) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const tIdx = nr * 8 + nc;
          const target = board[tIdx];
          if (!target || target.color === opp) {
            moves.push({ from: i, to: tIdx, piece: 'n', color: turn, captured: target?.type });
          }
        }
      }
    } else if (p.type === 'b' || p.type === 'r' || p.type === 'q') {
      const dirs: number[][] = [];
      if (p.type === 'b' || p.type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      if (p.type === 'r' || p.type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      for (const [dr, dc] of dirs) {
        let nr = row + dr;
        let nc = col + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const tIdx = nr * 8 + nc;
          const target = board[tIdx];
          if (!target) {
            moves.push({ from: i, to: tIdx, piece: p.type, color: turn });
          } else {
            if (target.color === opp) {
              moves.push({ from: i, to: tIdx, piece: p.type, color: turn, captured: target.type });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (p.type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = row + dr;
          const nc = col + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const tIdx = nr * 8 + nc;
            const target = board[tIdx];
            if (!target || target.color === opp) {
              moves.push({ from: i, to: tIdx, piece: 'k', color: turn, captured: target?.type });
            }
          }
        }
      }

      // Castling
      if (turn === 'w' && i === 60 && !isSquareAttacked(state, 60, 'b')) {
        if (
          state.castling.K &&
          !board[61] &&
          !board[62] &&
          board[63]?.type === 'r' &&
          board[63]?.color === 'w' &&
          !isSquareAttacked(state, 61, 'b') &&
          !isSquareAttacked(state, 62, 'b')
        ) {
          moves.push({ from: 60, to: 62, piece: 'k', color: 'w', isCastle: 'K' });
        }
        if (
          state.castling.Q &&
          !board[59] &&
          !board[58] &&
          !board[57] &&
          board[56]?.type === 'r' &&
          board[56]?.color === 'w' &&
          !isSquareAttacked(state, 59, 'b') &&
          !isSquareAttacked(state, 58, 'b')
        ) {
          moves.push({ from: 60, to: 58, piece: 'k', color: 'w', isCastle: 'Q' });
        }
      } else if (turn === 'b' && i === 4 && !isSquareAttacked(state, 4, 'w')) {
        if (
          state.castling.k &&
          !board[5] &&
          !board[6] &&
          board[7]?.type === 'r' &&
          board[7]?.color === 'b' &&
          !isSquareAttacked(state, 5, 'w') &&
          !isSquareAttacked(state, 6, 'w')
        ) {
          moves.push({ from: 4, to: 6, piece: 'k', color: 'b', isCastle: 'k' });
        }
        if (
          state.castling.q &&
          !board[3] &&
          !board[2] &&
          !board[1] &&
          board[0]?.type === 'r' &&
          board[0]?.color === 'b' &&
          !isSquareAttacked(state, 3, 'w') &&
          !isSquareAttacked(state, 2, 'w')
        ) {
          moves.push({ from: 4, to: 2, piece: 'k', color: 'b', isCastle: 'q' });
        }
      }
    }
  }

  return moves;
}

export function generateLegalRawMoves(state: InternalState): RawMove[] {
  const pseudo = generatePseudoLegalMoves(state);
  const legal: RawMove[] = [];
  for (const m of pseudo) {
    const next = applyRawMove(state, m);
    if (!isInCheck(next, m.color)) {
      legal.push(m);
    }
  }
  return legal;
}

function buildSan(state: InternalState, move: RawMove, allLegal: RawMove[]): string {
  const fromSq = indexToSquare(move.from);
  const toSq = indexToSquare(move.to);

  let san = '';
  if (move.isCastle === 'K' || move.isCastle === 'k') {
    san = 'O-O';
  } else if (move.isCastle === 'Q' || move.isCastle === 'q') {
    san = 'O-O-O';
  } else if (move.piece === 'p') {
    if (move.captured) {
      san = `${fromSq[0]}x${toSq}`;
    } else {
      san = toSq;
    }
    if (move.promotion) {
      san += `=${move.promotion.toUpperCase()}`;
    }
  } else {
    const letter = move.piece.toUpperCase();
    const ambig = allLegal.filter(
      (other) =>
        other.from !== move.from &&
        other.to === move.to &&
        other.piece === move.piece,
    );
    let disambig = '';
    if (ambig.length > 0) {
      const sameFile = ambig.some((o) => indexToSquare(o.from)[0] === fromSq[0]);
      const sameRank = ambig.some((o) => indexToSquare(o.from)[1] === fromSq[1]);
      if (!sameFile) {
        disambig = fromSq[0];
      } else if (!sameRank) {
        disambig = fromSq[1];
      } else {
        disambig = fromSq;
      }
    }
    san = `${letter}${disambig}${move.captured ? 'x' : ''}${toSq}`;
  }

  const next = applyRawMove(state, move);
  const nextOppInCheck = isInCheck(next, next.turn);
  if (nextOppInCheck) {
    const oppLegal = generateLegalRawMoves(next);
    san += oppLegal.length === 0 ? '#' : '+';
  }
  return san;
}

export function getLegalMoves(fen: string, fromSquare?: Square): Move[] {
  const state = parseFen(fen);
  const allLegal = generateLegalRawMoves(state);
  const filtered = fromSquare
    ? allLegal.filter((m) => indexToSquare(m.from) === fromSquare)
    : allLegal;

  return filtered.map((m) => {
    const from = indexToSquare(m.from);
    const to = indexToSquare(m.to);
    return {
      from,
      to,
      piece: m.piece,
      color: m.color,
      captured: m.captured,
      promotion: m.promotion,
      isEnPassant: m.isEnPassant,
      isCastle: m.isCastle,
      san: buildSan(state, m, allLegal),
      uci: `${from}${to}${m.promotion || ''}`,
    };
  });
}

export function makeMoveUci(
  fen: string,
  uci: string,
): { fen: string; move: Move } | null {
  const normalized = uci.trim().toLowerCase();
  const legal = getLegalMoves(fen);
  const match = legal.find((m) => m.uci === normalized);
  if (!match) return null;

  const state = parseFen(fen);
  const nextState = applyRawMove(state, {
    from: squareToIndex(match.from),
    to: squareToIndex(match.to),
    piece: match.piece,
    color: match.color,
    captured: match.captured,
    promotion: match.promotion,
    isEnPassant: match.isEnPassant,
    isCastle: match.isCastle,
  });

  return {
    fen: serializeFen(nextState),
    move: match,
  };
}

function cleanSanToken(token: string): string {
  return token.replace(/[+#!?]+$/g, '').replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O');
}

export function makeMoveSan(
  fen: string,
  sanInput: string,
): { fen: string; move: Move } | null {
  const target = cleanSanToken(sanInput.trim());
  const legal = getLegalMoves(fen);
  const exact = legal.find((m) => cleanSanToken(m.san) === target);
  if (!exact) return null;
  return makeMoveUci(fen, exact.uci);
}

export function getGameStatus(fen: string, positionHistory?: string[]): {
  inCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  drawReason?: string;
  winner?: Color;
  turn: Color;
} {
  const state = parseFen(fen);
  const inCheck = isInCheck(state, state.turn);
  const legal = generateLegalRawMoves(state);

  if (legal.length === 0) {
    if (inCheck) {
      return {
        inCheck: true,
        isCheckmate: true,
        isStalemate: false,
        isDraw: false,
        winner: state.turn === 'w' ? 'b' : 'w',
        turn: state.turn,
      };
    }
    return {
      inCheck: false,
      isCheckmate: false,
      isStalemate: true,
      isDraw: true,
      drawReason: 'Ahogado',
      turn: state.turn,
    };
  }

  if (state.halfmove >= 100) {
    return {
      inCheck,
      isCheckmate: false,
      isStalemate: false,
      isDraw: true,
      drawReason: 'Regla de los 50 movimientos',
      turn: state.turn,
    };
  }

  // Insufficient material check
  const pieces: { type: PieceType; color: Color; idx: number }[] = [];
  for (let i = 0; i < 64; i++) {
    const p = state.board[i];
    if (p && p.type !== 'k') pieces.push({ ...p, idx: i });
  }
  if (pieces.length === 0) {
    return {
      inCheck,
      isCheckmate: false,
      isStalemate: false,
      isDraw: true,
      drawReason: 'Material insuficiente',
      turn: state.turn,
    };
  }
  if (pieces.length === 1 && (pieces[0].type === 'n' || pieces[0].type === 'b')) {
    return {
      inCheck,
      isCheckmate: false,
      isStalemate: false,
      isDraw: true,
      drawReason: 'Material insuficiente',
      turn: state.turn,
    };
  }

  // Threefold repetition check (board + turn + castling + ep)
  if (positionHistory && positionHistory.length >= 5) {
    const key = fen.split(' ').slice(0, 4).join(' ');
    const count = positionHistory.filter(
      (f) => f.split(' ').slice(0, 4).join(' ') === key,
    ).length;
    if (count >= 3) {
      return {
        inCheck,
        isCheckmate: false,
        isStalemate: false,
        isDraw: true,
        drawReason: 'Triple repetición',
        turn: state.turn,
      };
    }
  }

  return {
    inCheck,
    isCheckmate: false,
    isStalemate: false,
    isDraw: false,
    turn: state.turn,
  };
}

export interface ParsedPgnResult {
  headers: Record<string, string>;
  initialFen: string;
  moves: {
    ply: number;
    moveNumber: number;
    color: Color;
    san: string;
    uci: string;
    from: string;
    to: string;
    fenBefore: string;
    fenAfter: string;
  }[];
  result: string;
  error?: string;
}

export function parsePgn(pgnText: string): ParsedPgnResult {
  const headers: Record<string, string> = {};
  const headerRegex = /\[\s*([A-Za-z0-9_]+)\s+"([^"]*)"\s*\]/g;
  let match: RegExpExecArray | null;
  while ((match = headerRegex.exec(pgnText)) !== null) {
    headers[match[1]] = match[2];
  }

  const initialFen = headers.FEN || INITIAL_FEN;

  // Strip headers
  let body = pgnText.replace(/\[\s*[A-Za-z0-9_]+\s+"[^"]*"\s*\]/g, ' ');
  // Strip comments {...} and ; line comments
  body = body.replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ');
  // Strip nested variations (...) iteratively
  let prevLen = -1;
  while (body.length !== prevLen) {
    prevLen = body.length;
    body = body.replace(/\([^()]*\)/g, ' ');
  }
  // Strip NAGs ($1, $2) and move numbers (1., 1...)
  body = body
    .replace(/\$\d+/g, ' ')
    .replace(/\d+\.+/g, ' ')
    .trim();

  const rawTokens = body.split(/\s+/).filter(Boolean);
  const moves: ParsedPgnResult['moves'] = [];
  let currentFen = initialFen;
  let result = headers.Result || '*';

  for (const tok of rawTokens) {
    if (tok === '1-0' || tok === '0-1' || tok === '1/2-1/2' || tok === '*') {
      result = tok;
      break;
    }
    const stateBefore = parseFen(currentFen);
    const res = makeMoveSan(currentFen, tok);
    if (!res) {
      return {
        headers,
        initialFen,
        moves,
        result,
        error: `Jugada inválida o ilegal en PGN: "${tok}"`,
      };
    }
    moves.push({
      ply: moves.length + 1,
      moveNumber: stateBefore.fullmove,
      color: stateBefore.turn,
      san: res.move.san,
      uci: res.move.uci,
      from: res.move.from,
      to: res.move.to,
      fenBefore: currentFen,
      fenAfter: res.fen,
    });
    currentFen = res.fen;
  }

  return { headers, initialFen, moves, result };
}

export function buildPgnFromMoves(
  sans: string[],
  headers: Record<string, string> = {},
  result = '*',
): string {
  const defaultHeaders: Record<string, string> = {
    Event: 'Partida en Gambito',
    Site: 'Gambito Academia',
    White: 'Jugador',
    Black: 'Bot',
    Result: result,
    ...headers,
  };
  const headerLines = Object.entries(defaultHeaders)
    .map(([k, v]) => `[${k} "${v}"]`)
    .join('\n');

  const parts: string[] = [];
  for (let i = 0; i < sans.length; i += 2) {
    const moveNum = Math.floor(i / 2) + 1;
    const w = sans[i];
    const b = sans[i + 1];
    parts.push(b ? `${moveNum}. ${w} ${b}` : `${moveNum}. ${w}`);
  }
  return `${headerLines}\n\n${parts.join(' ')} ${result}`.trim();
}
