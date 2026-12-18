import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  AnalyzedGameRecord,
  ProgressCategory,
  ProgressRecord,
  ProgressStatus,
  UserProfile,
} from '../types/chess';

const LOCAL_PROFILE_KEY = 'gambito_local_profile_v1';
const LOCAL_PROGRESS_KEY = 'gambito_local_progress_v1';
const LOCAL_GAMES_KEY = 'gambito_local_games_v1';

const DEFAULT_PROFILE: UserProfile = {
  uid: 'local-guest',
  displayName: 'Invitado',
  puzzleElo: 800,
  puzzleStreak: 0,
  bestPuzzleStreak: 0,
  puzzlesSolvedCount: 0,
  lessonsCompletedCount: 0,
  openingsMasteredCount: 0,
  botsDefeatedCount: 0,
};

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || 'item_default';
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserProfile;
  progressMap: Record<string, ProgressRecord>;
  analyzedGames: AnalyzedGameRecord[];
  authError: string | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  recordProgress: (
    itemId: string,
    category: ProgressCategory,
    status: ProgressStatus,
    eloDelta?: number,
    streakUpdate?: 'increment' | 'reset',
  ) => Promise<void>;
  saveAnalyzedGame: (game: Omit<AnalyzedGameRecord, 'uid'>) => Promise<void>;
  deleteAnalyzedGame: (gameId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadLocalProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadLocalProgress(): Record<string, ProgressRecord> {
  try {
    const raw = localStorage.getItem(LOCAL_PROGRESS_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function loadLocalGames(): AnalyzedGameRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_GAMES_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(() => loadLocalProfile());
  const [progressMap, setProgressMap] = useState<Record<string, ProgressRecord>>(() =>
    loadLocalProgress(),
  );
  const [analyzedGames, setAnalyzedGames] = useState<AnalyzedGameRecord[]>(() => loadLocalGames());
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const loadUserCloudData = useCallback(async (firebaseUser: User) => {
    const uid = sanitizeId(firebaseUser.uid);
    const userRef = doc(db, 'users', uid);

    let loadedProfile: UserProfile;
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const d = snap.data();
        loadedProfile = {
          uid,
          displayName: String(d.displayName || firebaseUser.displayName || 'Jugador').slice(0, 80),
          photoURL: d.photoURL ? String(d.photoURL).slice(0, 500) : undefined,
          puzzleElo: Number(d.puzzleElo ?? 800),
          puzzleStreak: Number(d.puzzleStreak ?? 0),
          bestPuzzleStreak: Number(d.bestPuzzleStreak ?? 0),
          puzzlesSolvedCount: Number(d.puzzlesSolvedCount ?? 0),
          lessonsCompletedCount: Number(d.lessonsCompletedCount ?? 0),
          openingsMasteredCount: Number(d.openingsMasteredCount ?? 0),
          botsDefeatedCount: Number(d.botsDefeatedCount ?? 0),
        };
      } else {
        const displayName = (firebaseUser.displayName || 'Jugador de Gambito').slice(0, 80);
        const newDoc: Record<string, unknown> = {
          uid,
          displayName,
          puzzleElo: 800,
          puzzleStreak: 0,
          bestPuzzleStreak: 0,
          puzzlesSolvedCount: 0,
          lessonsCompletedCount: 0,
          openingsMasteredCount: 0,
          botsDefeatedCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (firebaseUser.photoURL) {
          newDoc.photoURL = firebaseUser.photoURL.slice(0, 500);
        }
        await setDoc(userRef, newDoc);
        loadedProfile = {
          uid,
          displayName,
          photoURL: firebaseUser.photoURL ? firebaseUser.photoURL.slice(0, 500) : undefined,
          puzzleElo: 800,
          puzzleStreak: 0,
          bestPuzzleStreak: 0,
          puzzlesSolvedCount: 0,
          lessonsCompletedCount: 0,
          openingsMasteredCount: 0,
          botsDefeatedCount: 0,
        };
      }
      setProfile(loadedProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }

    try {
      const progressPath = `users/${uid}/progress`;
      const progressQuery = query(
        collection(db, progressPath),
        where('uid', '==', uid),
        limit(200),
      );
      const progressSnap = await getDocs(progressQuery);
      const map: Record<string, ProgressRecord> = {};
      progressSnap.forEach((docSnap) => {
        const data = docSnap.data();
        const itemId = String(data.itemId || docSnap.id);
        map[itemId] = {
          uid,
          itemId,
          category: data.category as ProgressCategory,
          status: data.status as ProgressStatus,
          attempts: Number(data.attempts ?? 1),
        };
      });
      setProgressMap(map);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/progress`);
    }

    try {
      const gamesPath = `users/${uid}/analyzedGames`;
      const gamesQuery = query(
        collection(db, gamesPath),
        where('uid', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(40),
      );
      const gamesSnap = await getDocs(gamesQuery);
      const list: AnalyzedGameRecord[] = [];
      gamesSnap.forEach((docSnap) => {
        const d = docSnap.data();
        const createdAtIso =
          d.createdAt && typeof d.createdAt.toDate === 'function'
            ? d.createdAt.toDate().toISOString()
            : new Date().toISOString();
        list.push({
          uid,
          gameId: String(d.gameId || docSnap.id),
          title: String(d.title || 'Partida Analizada'),
          whitePlayer: String(d.whitePlayer || 'Blancas'),
          blackPlayer: String(d.blackPlayer || 'Negras'),
          result: String(d.result || '*'),
          pgn: String(d.pgn || ''),
          whiteAccuracy: Number(d.whiteAccuracy ?? 0),
          blackAccuracy: Number(d.blackAccuracy ?? 0),
          summary: String(d.summary || ''),
          keyTip: String(d.keyTip || ''),
          moves: Array.isArray(d.moves) ? d.moves : [],
          createdAt: createdAtIso,
        });
      });
      setAnalyzedGames(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/analyzedGames`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await loadUserCloudData(firebaseUser);
        } catch (err) {
          console.error(err);
        }
      } else {
        setProfile(loadLocalProfile());
        setProgressMap(loadLocalProgress());
        setAnalyzedGames(loadLocalGames());
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadUserCloudData]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'No se pudo iniciar sesión con Google.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const recordProgress = useCallback(
    async (
      rawItemId: string,
      category: ProgressCategory,
      status: ProgressStatus,
      eloDelta = 0,
      streakUpdate?: 'increment' | 'reset',
    ) => {
      const itemId = sanitizeId(rawItemId);
      const prevRecord = progressMap[itemId];
      const alreadyCompleted =
        prevRecord && (prevRecord.status === 'completed' || prevRecord.status === 'defeated');

      const nextStatus: ProgressStatus = alreadyCompleted ? prevRecord.status : status;
      const nextAttempts = clamp((prevRecord?.attempts ?? 0) + 1, 1, 10000);

      const newlyCompleted =
        !alreadyCompleted && (status === 'completed' || status === 'defeated');

      const nextStreak =
        streakUpdate === 'increment'
          ? clamp(profile.puzzleStreak + 1, 0, 10000)
          : streakUpdate === 'reset'
            ? 0
            : profile.puzzleStreak;

      const nextProfile: UserProfile = {
        ...profile,
        puzzleElo: clamp(profile.puzzleElo + eloDelta, 100, 3500),
        puzzleStreak: nextStreak,
        bestPuzzleStreak: Math.max(profile.bestPuzzleStreak, nextStreak),
        puzzlesSolvedCount: clamp(
          profile.puzzlesSolvedCount + (newlyCompleted && category === 'puzzle' ? 1 : 0),
          0,
          50000,
        ),
        lessonsCompletedCount: clamp(
          profile.lessonsCompletedCount + (newlyCompleted && category === 'lesson' ? 1 : 0),
          0,
          500,
        ),
        openingsMasteredCount: clamp(
          profile.openingsMasteredCount + (newlyCompleted && category === 'opening' ? 1 : 0),
          0,
          500,
        ),
        botsDefeatedCount: clamp(
          profile.botsDefeatedCount + (newlyCompleted && category === 'bot' ? 1 : 0),
          0,
          500,
        ),
      };

      const nextRecord: ProgressRecord = {
        uid: user ? sanitizeId(user.uid) : 'local-guest',
        itemId,
        category,
        status: nextStatus,
        attempts: nextAttempts,
      };

      setProfile(nextProfile);
      const updatedMap = { ...progressMap, [itemId]: nextRecord };
      setProgressMap(updatedMap);

      if (!user) {
        try {
          localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(nextProfile));
          localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(updatedMap));
        } catch {
          // ignore storage quota
        }
        return;
      }

      const uid = sanitizeId(user.uid);
      const progressRef = doc(db, 'users', uid, 'progress', itemId);
      const userRef = doc(db, 'users', uid);

      try {
        if (prevRecord) {
          await updateDoc(progressRef, {
            status: nextStatus,
            attempts: nextAttempts,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(progressRef, {
            uid,
            itemId,
            category,
            status: nextStatus,
            attempts: nextAttempts,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await updateDoc(userRef, {
          puzzleElo: nextProfile.puzzleElo,
          puzzleStreak: nextProfile.puzzleStreak,
          bestPuzzleStreak: nextProfile.bestPuzzleStreak,
          puzzlesSolvedCount: nextProfile.puzzlesSolvedCount,
          lessonsCompletedCount: nextProfile.lessonsCompletedCount,
          openingsMasteredCount: nextProfile.openingsMasteredCount,
          botsDefeatedCount: nextProfile.botsDefeatedCount,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}/progress/${itemId}`);
      }
    },
    [profile, progressMap, user],
  );

  const saveAnalyzedGame = useCallback(
    async (game: Omit<AnalyzedGameRecord, 'uid'>) => {
      const gameId = sanitizeId(game.gameId);
      const uid = user ? sanitizeId(user.uid) : 'local-guest';

      const boundedMoves = game.moves.slice(0, 300).map((m) => ({
        ply: m.ply,
        moveNumber: m.moveNumber,
        color: m.color,
        san: String(m.san).slice(0, 16),
        uci: String(m.uci).slice(0, 8),
        from: String(m.from).slice(0, 4),
        to: String(m.to).slice(0, 4),
        fenBefore: String(m.fenBefore).slice(0, 120),
        fenAfter: String(m.fenAfter).slice(0, 120),
        evalCp: Number(m.evalCp ?? 0),
        mateIn: m.mateIn ?? null,
        classification: m.classification,
        comment: String(m.comment || '').slice(0, 400),
        bestMove: m.bestMove ? String(m.bestMove).slice(0, 20) : '',
      }));

      const normalized: AnalyzedGameRecord = {
        uid,
        gameId,
        title: game.title.slice(0, 140) || 'Partida Analizada',
        whitePlayer: game.whitePlayer.slice(0, 80) || 'Blancas',
        blackPlayer: game.blackPlayer.slice(0, 80) || 'Negras',
        result: game.result.slice(0, 16) || '*',
        pgn: game.pgn.slice(0, 16000),
        whiteAccuracy: clamp(game.whiteAccuracy, 0, 100),
        blackAccuracy: clamp(game.blackAccuracy, 0, 100),
        summary: game.summary.slice(0, 2000) || 'Resumen generado.',
        keyTip: game.keyTip.slice(0, 1000) || 'Revisa tus jugadas tácticas.',
        moves: boundedMoves,
        createdAt: new Date().toISOString(),
      };

      const nextList = [normalized, ...analyzedGames.filter((g) => g.gameId !== gameId)];
      setAnalyzedGames(nextList);

      if (!user) {
        try {
          localStorage.setItem(LOCAL_GAMES_KEY, JSON.stringify(nextList.slice(0, 20)));
        } catch {
          // ignore
        }
        return;
      }

      const gameRef = doc(db, 'users', uid, 'analyzedGames', gameId);
      try {
        await setDoc(gameRef, {
          uid,
          gameId,
          title: normalized.title,
          whitePlayer: normalized.whitePlayer,
          blackPlayer: normalized.blackPlayer,
          result: normalized.result,
          pgn: normalized.pgn,
          whiteAccuracy: normalized.whiteAccuracy,
          blackAccuracy: normalized.blackAccuracy,
          summary: normalized.summary,
          keyTip: normalized.keyTip,
          moves: normalized.moves,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${uid}/analyzedGames/${gameId}`);
      }
    },
    [analyzedGames, user],
  );

  const deleteAnalyzedGame = useCallback(
    async (rawGameId: string) => {
      const gameId = sanitizeId(rawGameId);
      const nextList = analyzedGames.filter((g) => g.gameId !== gameId);
      setAnalyzedGames(nextList);

      if (!user) {
        try {
          localStorage.setItem(LOCAL_GAMES_KEY, JSON.stringify(nextList));
        } catch {
          // ignore
        }
        return;
      }

      const uid = sanitizeId(user.uid);
      const gameRef = doc(db, 'users', uid, 'analyzedGames', gameId);
      try {
        await deleteDoc(gameRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${uid}/analyzedGames/${gameId}`);
      }
    },
    [analyzedGames, user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        profile,
        progressMap,
        analyzedGames,
        authError,
        signingIn,
        signInWithGoogle,
        logout,
        recordProgress,
        saveAnalyzedGame,
        deleteAnalyzedGame,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
