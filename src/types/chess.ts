export type Color = 'w' | 'b';

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface Piece {
  type: PieceType;
  color: Color;
}

export type Square = string; // e.g. 'e4'

export interface Move {
  from: Square;
  to: Square;
  piece: PieceType;
  color: Color;
  captured?: PieceType;
  promotion?: PieceType;
  isEnPassant?: boolean;
  isCastle?: 'K' | 'Q' | 'k' | 'q';
  san: string;
  uci: string;
}

export type MoveClassification =
  | 'BRILLIANT'
  | 'GREAT'
  | 'BEST'
  | 'EXCELLENT'
  | 'GOOD'
  | 'INACCURACY'
  | 'MISTAKE'
  | 'BLUNDER';

export interface AnalyzedMoveEntry {
  ply: number;
  moveNumber: number;
  color: Color;
  san: string;
  uci: string;
  from: string;
  to: string;
  fenBefore: string;
  fenAfter: string;
  evalCp: number;
  mateIn?: number | null;
  classification: MoveClassification;
  comment: string;
  bestMove?: string;
}

export interface AnalyzedGameRecord {
  uid: string;
  gameId: string;
  title: string;
  whitePlayer: string;
  blackPlayer: string;
  result: string;
  pgn: string;
  whiteAccuracy: number;
  blackAccuracy: number;
  summary: string;
  keyTip: string;
  moves: AnalyzedMoveEntry[];
  createdAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  puzzleElo: number;
  puzzleStreak: number;
  bestPuzzleStreak: number;
  puzzlesSolvedCount: number;
  lessonsCompletedCount: number;
  openingsMasteredCount: number;
  botsDefeatedCount: number;
}

export type ProgressCategory = 'puzzle' | 'lesson' | 'opening' | 'bot';
export type ProgressStatus = 'started' | 'completed' | 'defeated';

export interface ProgressRecord {
  uid: string;
  itemId: string;
  category: ProgressCategory;
  status: ProgressStatus;
  attempts: number;
}

export interface TacticalPuzzle {
  id: string;
  title: string;
  theme: string;
  elo: number;
  fen: string;
  solutionUci: string[]; // Alternating player move, opponent response, player move...
  hintText: string;
  explanation: string;
}

export interface LessonStep {
  instruction: string;
  fen: string;
  expectedUci: string[]; // Any accepted UCI move
  hint: string;
  successFeedback: string;
  highlightSquares?: Square[];
}

export interface Lesson {
  id: string;
  level: 'Principiante' | 'Intermedio' | 'Avanzado';
  eloRange: string;
  title: string;
  description: string;
  steps: LessonStep[];
}

export interface OpeningMoveNote {
  uci: string;
  san: string;
  comment: string;
}

export interface Opening {
  id: string;
  eco: string;
  name: string;
  category: 'Abiertas' | 'Semiabiertas' | 'Cerradas' | 'Indias y Flanco' | 'Gambitos';
  playerColor: Color;
  summary: string;
  keyIdeas: string[];
  trapWarning: string;
  moves: OpeningMoveNote[];
}

export interface ChessBot {
  id: string;
  name: string;
  elo: number;
  title: string;
  style: string;
  bio: string;
  searchDepth: number;
  noiseCp: number;
  signaturePiece: PieceType;
  accentColor: string;
  avatarUrl?: string;
}

export type BoardThemeId = 'classic' | 'wood' | 'blue' | 'gray' | 'lichess' | 'custom';

export type PieceStyleId = 'classic' | 'minimalist' | 'bold';

export interface BoardThemeColors {
  light: string;
  dark: string;
  lastLight: string;
  lastDark: string;
  selectedLight: string;
  selectedDark: string;
  coordOnLight: string;
  coordOnDark: string;
}

export interface AppearanceSettings {
  boardTheme: BoardThemeId;
  customLight: string;
  customDark: string;
  pieceStyle: PieceStyleId;
  showCoordinates: boolean;
  pieceAnimations: boolean;
}

export type ColorPreference = 'w' | 'b' | 'random';

export interface BotGameConfig {
  colorPreference: ColorPreference;
  showEvalBar: boolean;
  showAssistance: boolean;
  showMoveComments: boolean;
  showThreatArrows: boolean;
  difficultyElo: number;
}

