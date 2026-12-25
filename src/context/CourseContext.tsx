import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  getStandaloneUrl,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutUser,
} from '../firebase';
import type {
  DialogueAttemptDoc,
  LessonProgressDoc,
  SavedPhraseDoc,
} from '../data/types';
import { setAudioErrorListener, setAudioStateListener } from '../utils/audioEngine';

interface AuthNotice {
  message: string;
  needsExternalBrowser?: boolean;
  standaloneUrl?: string;
}

interface CourseContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authNotice: AuthNotice | null;
  clearAuthNotice: () => void;
  signIn: () => Promise<User | null>;
  signOut: () => Promise<void>;
  playingAudioId: string | null;
  progressByDay: Record<number, LessonProgressDoc>;
  savedPhrases: SavedPhraseDoc[];
  dialogueAttempts: DialogueAttemptDoc[];
  saveDayProgress: (input: {
    dayNumber: number;
    completed?: boolean;
    quizScore?: number;
    addDrillId?: string;
  }) => Promise<boolean>;
  toggleSavePhrase: (phrase: {
    phraseKey: string;
    ptPt: string;
    esMeaning: string;
    pronunciationTip?: string;
    category: string;
    audioId?: string;
  }) => Promise<boolean>;
  addCustomPhrase: (phrase: {
    ptPt: string;
    esMeaning: string;
    category: string;
    pronunciationTip?: string;
    personalNote?: string;
  }) => Promise<boolean>;
  updatePhraseMastery: (docId: string, mastery: 'learning' | 'mastered') => Promise<boolean>;
  deleteSavedPhrase: (docId: string) => Promise<boolean>;
  recordDialogueAttempt: (input: {
    scenarioId: string;
    scenarioTitle: string;
    score: number;
    perfectTurns: number;
    totalTurns: number;
  }) => Promise<boolean>;
  toast: string | null;
  showToast: (msg: string) => void;
}

const CourseContext = createContext<CourseContextValue | null>(null);

export const CourseProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<AuthNotice | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [progressByDay, setProgressByDay] = useState<Record<number, LessonProgressDoc>>({});
  const [savedPhrases, setSavedPhrases] = useState<SavedPhraseDoc[]>([]);
  const [dialogueAttempts, setDialogueAttempts] = useState<DialogueAttemptDoc[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    setAudioStateListener(setPlayingAudioId);
    setAudioErrorListener(showToast);
    return () => {
      setAudioStateListener(() => {});
      setAudioErrorListener(() => {});
    };
  }, [showToast]);

  useEffect(() => {
    let unsubProgress: Unsubscribe | null = null;
    let unsubPhrases: Unsubscribe | null = null;
    let unsubDialogues: Unsubscribe | null = null;

    const cleanupListeners = () => {
      unsubProgress?.();
      unsubPhrases?.();
      unsubDialogues?.();
      unsubProgress = null;
      unsubPhrases = null;
      unsubDialogues = null;
    };

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      cleanupListeners();
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        setProgressByDay({});
        setSavedPhrases([]);
        setDialogueAttempts([]);
        return;
      }

      const progressQuery = query(
        collection(db, 'lessonProgress'),
        where('ownerId', '==', currentUser.uid)
      );
      unsubProgress = onSnapshot(
        progressQuery,
        (snap) => {
          const map: Record<number, LessonProgressDoc> = {};
          snap.forEach((docSnap) => {
            const data = docSnap.data() as LessonProgressDoc;
            map[data.dayNumber] = data;
          });
          setProgressByDay(map);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'lessonProgress')
      );

      const phrasesQuery = query(
        collection(db, 'savedPhrases'),
        where('ownerId', '==', currentUser.uid)
      );
      unsubPhrases = onSnapshot(
        phrasesQuery,
        (snap) => {
          const list: SavedPhraseDoc[] = [];
          snap.forEach((docSnap) => {
            list.push({ id: docSnap.id, ...(docSnap.data() as SavedPhraseDoc) });
          });
          list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
          setSavedPhrases(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'savedPhrases')
      );

      const dialoguesQuery = query(
        collection(db, 'dialogueAttempts'),
        where('ownerId', '==', currentUser.uid)
      );
      unsubDialogues = onSnapshot(
        dialoguesQuery,
        (snap) => {
          const list: DialogueAttemptDoc[] = [];
          snap.forEach((docSnap) => {
            list.push({ id: docSnap.id, ...(docSnap.data() as DialogueAttemptDoc) });
          });
          list.sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));
          setDialogueAttempts(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'dialogueAttempts')
      );
    });

    return () => {
      cleanupListeners();
      unsubAuth();
    };
  }, []);

  const signIn = useCallback(async (): Promise<User | null> => {
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      const res = await signInWithGooglePopup();
      if (res.user) {
        showToast(`¡Bem-vindo, ${res.user.displayName?.split(' ')[0] || 'amigo'}! Tu progreso se sincroniza en la nube.`);
        return res.user;
      }
      if (res.errorMessage) {
        setAuthNotice({
          message: res.errorMessage,
          needsExternalBrowser: res.needsExternalBrowser,
          standaloneUrl: getStandaloneUrl(),
        });
      }
      return null;
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const ensureAuthenticatedUser = useCallback(async (): Promise<User | null> => {
    if (auth.currentUser) return auth.currentUser;
    return await signIn();
  }, [signIn]);

  const signOut = useCallback(async () => {
    await signOutUser();
    showToast('Sesión cerrada.');
  }, [showToast]);

  const saveDayProgress: CourseContextValue['saveDayProgress'] = useCallback(
    async ({ dayNumber, completed, quizScore, addDrillId }) => {
      const activeUser = await ensureAuthenticatedUser();
      if (!activeUser) return false;

      const existing = progressByDay[dayNumber];
      const nextDrills = Array.from(
        new Set([...(existing?.completedDrills || []), ...(addDrillId ? [addDrillId] : [])])
      ).slice(0, 30);

      const payload: LessonProgressDoc = {
        ownerId: activeUser.uid,
        dayNumber,
        completed: completed ?? existing?.completed ?? false,
        quizScore: Math.max(existing?.quizScore ?? 0, quizScore ?? 0),
        completedDrills: nextDrills,
        updatedAt: new Date().toISOString(),
      };

      const docId = `${activeUser.uid}_day${dayNumber}`;
      try {
        await setDoc(doc(db, 'lessonProgress', docId), payload);
        showToast(
          completed
            ? `¡Día ${dayNumber} guardado en tu cuenta!`
            : `Progreso del Día ${dayNumber} sincronizado.`
        );
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `lessonProgress/${docId}`);
      }
    },
    [ensureAuthenticatedUser, progressByDay, showToast]
  );

  const toggleSavePhrase: CourseContextValue['toggleSavePhrase'] = useCallback(
    async (phrase) => {
      const activeUser = await ensureAuthenticatedUser();
      if (!activeUser) return false;

      const normalizedKey = phrase.phraseKey
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 80);
      const safeKey = normalizedKey || `phrase_${Date.now()}`;
      const docId = `${activeUser.uid}_${safeKey}`;
      const existing = savedPhrases.find(
        (p) =>
          p.id === docId ||
          p.phraseKey === safeKey ||
          p.phraseKey === phrase.phraseKey
      );

      if (existing?.id) {
        try {
          await deleteDoc(doc(db, 'savedPhrases', existing.id));
          showToast('Frase retirada de Mi cuaderno.');
          return true;
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `savedPhrases/${existing.id}`);
        }
      }

      const now = new Date().toISOString();
      const payload: SavedPhraseDoc = {
        ownerId: activeUser.uid,
        phraseKey: safeKey,
        ptPt: phrase.ptPt.slice(0, 240),
        esMeaning: phrase.esMeaning.slice(0, 240),
        ...(phrase.pronunciationTip
          ? { pronunciationTip: phrase.pronunciationTip.slice(0, 300) }
          : {}),
        category: phrase.category.slice(0, 60),
        ...(phrase.audioId ? { audioId: phrase.audioId.slice(0, 120) } : {}),
        mastery: 'learning',
        createdAt: now,
        updatedAt: now,
      };

      try {
        await setDoc(doc(db, 'savedPhrases', docId), payload);
        showToast('Guardada en Mi cuaderno.');
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `savedPhrases/${docId}`);
      }
    },
    [ensureAuthenticatedUser, savedPhrases, showToast]
  );

  const addCustomPhrase: CourseContextValue['addCustomPhrase'] = useCallback(
    async (phrase) => {
      const activeUser = await ensureAuthenticatedUser();
      if (!activeUser) return false;

      const ptPt = phrase.ptPt.trim().slice(0, 240);
      const esMeaning = phrase.esMeaning.trim().slice(0, 240);
      if (!ptPt || !esMeaning) return false;

      const key = `custom_${Date.now()}`;
      const docId = `${activeUser.uid}_${key}`;
      const now = new Date().toISOString();
      const payload: SavedPhraseDoc = {
        ownerId: activeUser.uid,
        phraseKey: key,
        ptPt,
        esMeaning,
        category: (phrase.category.trim() || 'Propia').slice(0, 60),
        mastery: 'learning',
        ...(phrase.pronunciationTip?.trim()
          ? { pronunciationTip: phrase.pronunciationTip.trim().slice(0, 300) }
          : {}),
        ...(phrase.personalNote?.trim()
          ? { personalNote: phrase.personalNote.trim().slice(0, 400) }
          : {}),
        createdAt: now,
        updatedAt: now,
      };

      try {
        await setDoc(doc(db, 'savedPhrases', docId), payload);
        showToast('Nota añadida a Mi cuaderno.');
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `savedPhrases/${docId}`);
      }
    },
    [ensureAuthenticatedUser, showToast]
  );

  const updatePhraseMastery: CourseContextValue['updatePhraseMastery'] = useCallback(
    async (docId, mastery) => {
      const activeUser = await ensureAuthenticatedUser();
      if (!activeUser) return false;

      try {
        await updateDoc(doc(db, 'savedPhrases', docId), {
          mastery,
          updatedAt: new Date().toISOString(),
        });
        showToast(mastery === 'mastered' ? '¡Marcada como dominada!' : 'Devuelta a repaso.');
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `savedPhrases/${docId}`);
      }
    },
    [ensureAuthenticatedUser, showToast]
  );

  const deleteSavedPhrase: CourseContextValue['deleteSavedPhrase'] = useCallback(
    async (docId) => {
      const activeUser = await ensureAuthenticatedUser();
      if (!activeUser) return false;

      try {
        await deleteDoc(doc(db, 'savedPhrases', docId));
        showToast('Frase eliminada.');
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `savedPhrases/${docId}`);
      }
    },
    [ensureAuthenticatedUser, showToast]
  );

  const recordDialogueAttempt: CourseContextValue['recordDialogueAttempt'] = useCallback(
    async (input) => {
      const activeUser = await ensureAuthenticatedUser();
      if (!activeUser) return false;

      const docId = `${activeUser.uid}_${input.scenarioId}_${Date.now()}`;
      const payload: DialogueAttemptDoc = {
        ownerId: activeUser.uid,
        scenarioId: input.scenarioId.slice(0, 80),
        scenarioTitle: input.scenarioTitle.slice(0, 140),
        score: Math.max(0, Math.min(100, Math.round(input.score))),
        perfectTurns: Math.max(0, Math.min(50, input.perfectTurns)),
        totalTurns: Math.max(1, Math.min(50, input.totalTurns)),
        completedAt: new Date().toISOString(),
      };

      try {
        await setDoc(doc(db, 'dialogueAttempts', docId), payload);
        showToast(`¡Diálogo guardado! Puntaje: ${payload.score}%`);
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `dialogueAttempts/${docId}`);
      }
    },
    [ensureAuthenticatedUser, showToast]
  );

  return (
    <CourseContext.Provider
      value={{
        user,
        authReady,
        authBusy,
        authNotice,
        clearAuthNotice: () => setAuthNotice(null),
        signIn,
        signOut,
        playingAudioId,
        progressByDay,
        savedPhrases,
        dialogueAttempts,
        saveDayProgress,
        toggleSavePhrase,
        addCustomPhrase,
        updatePhraseMastery,
        deleteSavedPhrase,
        recordDialogueAttempt,
        toast,
        showToast,
      }}
    >
      {children}
    </CourseContext.Provider>
  );
};

export function useCourse() {
  const ctx = useContext(CourseContext);
  if (!ctx) throw new Error('useCourse must be used inside CourseProvider');
  return ctx;
}
