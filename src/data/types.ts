export type VoiceSpeaker = 'duarte' | 'raquel';

export interface CoursePhrase {
  id: string;
  audioId: string;
  speaker: VoiceSpeaker;
  ptPt: string;
  esMeaning: string;
  literalEs?: string;
  ipa: string;
  spanishCue: string;
  brTrap?: string;
  usageTip: string;
  register: 'respetuoso' | 'casual' | 'tasca' | 'sorpresa';
  category: string;
}

export interface DayQuizQuestion {
  id: string;
  prompt: string;
  audioId?: string;
  options: {
    label: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export type DayKind = 'lesson' | 'review' | 'milestone';

export interface CourseDay {
  day: number;
  month: 1 | 2;
  week: number;
  weekTitle: string;
  shortTitle: string;
  kind: DayKind;
  title: string;
  subtitle: string;
  durationMin: number;
  paretoRuleTitle: string;
  paretoRuleSummary: string;
  paretoBullets: string[];
  spanishLeverageNote: string;
  phrases: CoursePhrase[];
  quiz: DayQuizQuestion[];
  dailyChallenge: string;
  recommendedTab?: 'pronunciation' | 'dialogues' | 'arsenal' | 'phrasebook';
  recommendedTabLabel?: string;
}

export interface CourseWeekMeta {
  week: number;
  month: 1 | 2;
  title: string;
  focus: string;
  startDay: number;
  endDay: number;
}

export interface PronunciationPair {
  id: string;
  ruleTag: string;
  title: string;
  ptPtText: string;
  ptBrText: string;
  esMeaning: string;
  ipaPtPt: string;
  ipaPtBr: string;
  spanishArticulation: string;
  mouthTip: string;
  audioPtId: string;
  audioPtSlowId: string;
  audioBrId: string;
  speaker: VoiceSpeaker;
  highlightedSegments: { text: string; type: 'normal' | 'sh' | 'mute' | 'closed' | 'dry' }[];
}

export interface DialogueChoice {
  id: string;
  ptPt: string;
  esGloss: string;
  audioId: string;
  quality: 'native' | 'ok' | 'trap';
  feedback: string;
  reactionLine: string;
}

export interface DialogueTurn {
  id: string;
  speakerName: string;
  speakerRole: string;
  speakerVoice: VoiceSpeaker;
  linePt: string;
  lineEs: string;
  ipaHint: string;
  audioId: string;
  contextNote?: string;
  choices: DialogueChoice[];
}

export interface DialogueScenario {
  id: string;
  title: string;
  setting: string;
  regionTag: string;
  difficulty: string;
  summary: string;
  characters: string[];
  turns: DialogueTurn[];
}

export interface CulturalGem {
  id: string;
  category:
    | 'Tondela & Beira Alta'
    | 'Aveiro & Ria'
    | 'Lisboa & Tascas'
    | 'Modismos Top'
    | 'Falsos Amigos'
    | 'Cultura & Humor';
  title: string;
  ptPt: string;
  esMeaning: string;
  ipa: string;
  spanishCue: string;
  whyItSurprises: string;
  examplePt: string;
  exampleEs: string;
  audioId: string;
  exampleAudioId: string;
  speaker: VoiceSpeaker;
  regionBadge?: string;
}

export interface CourseData {
  weeks: CourseWeekMeta[];
  days: CourseDay[];
  pronunciationPairs: PronunciationPair[];
  dialogueScenarios: DialogueScenario[];
  culturalGems: CulturalGem[];
}

export interface LessonProgressDoc {
  ownerId: string;
  dayNumber: number;
  completed: boolean;
  quizScore: number;
  completedDrills: string[];
  updatedAt: string;
}

export interface SavedPhraseDoc {
  id?: string;
  ownerId: string;
  phraseKey: string;
  ptPt: string;
  esMeaning: string;
  pronunciationTip?: string;
  category: string;
  audioId?: string;
  mastery: 'learning' | 'mastered';
  personalNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DialogueAttemptDoc {
  id?: string;
  ownerId: string;
  scenarioId: string;
  scenarioTitle: string;
  score: number;
  perfectTurns: number;
  totalTurns: number;
  completedAt: string;
}
