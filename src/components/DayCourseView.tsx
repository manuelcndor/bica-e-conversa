import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Mic,
  RotateCcw,
} from 'lucide-react';
import { courseData, TOTAL_DAYS } from '../data/curriculum';
import { DaySearch, remainingMinutes } from './DaySearch';
import { useCourse } from '../context/CourseContext';
import { AudioButton } from './AudioButton';
import { ShadowingRecorder } from './ShadowingRecorder';
import { PortugueseText } from './PortugueseText';

interface DayCourseViewProps {
  selectedDay: number;
  onSelectDay: (day: number) => void;
  onNavigateTab: (
    tab: 'roadmap' | 'plan' | 'pronunciation' | 'dialogues' | 'arsenal' | 'phrasebook'
  ) => void;
}

const REGISTER_TAG: Record<string, { label: string; cls: string }> = {
  respetuoso: { label: 'Respetuoso', cls: 'bg-[#E7F3F8] text-[#1D5A8A]' },
  casual: { label: 'Casual', cls: 'bg-[#EDF3EC] text-[#2B6338]' },
  tasca: { label: 'Café y tasca', cls: 'bg-[#FBF3DB] text-[#855E14]' },
  sorpresa: { label: 'Cultural', cls: 'bg-[#FDEBEC] text-[#9F2F2D]' },
};

const KIND_TAG: Record<string, { label: string; cls: string }> = {
  lesson: { label: 'Micro-lección', cls: 'bg-[#F1F1EF] text-[#5D5B54]' },
  review: { label: 'Repaso espaciado', cls: 'bg-[#E7F3F8] text-[#1D5A8A]' },
  milestone: { label: 'Hito mensual', cls: 'bg-[#FBF3DB] text-[#855E14]' },
};

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export const DayCourseView: React.FC<DayCourseViewProps> = ({
  selectedDay,
  onSelectDay,
  onNavigateTab,
}) => {
  const { progressByDay, savedPhrases, toggleSavePhrase, saveDayProgress } = useCourse();
  const [openShadowingId, setOpenShadowingId] = useState<string | null>(null);
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});
  const [hideSpanish, setHideSpanish] = useState(false);
  const [revealedSpanish, setRevealedSpanish] = useState<Record<string, boolean>>({});
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [savingDay, setSavingDay] = useState(false);

  const dayObj = courseData.days.find((d) => d.day === selectedDay) || courseData.days[0];
  const dayProgress = progressByDay[dayObj.day];
  const savedKeys = new Set(savedPhrases.map((p) => p.phraseKey));
  const kindBadge = KIND_TAG[dayObj.kind] || KIND_TAG.lesson;

  useEffect(() => {
    setOpenShadowingId(null);
    setRevealedSpanish({});
  }, [selectedDay]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (isEditableElement(e.target) || document.querySelector('[role="dialog"]')) return;
      if (e.key === '[' && dayObj.day > 1) {
        e.preventDefault();
        onSelectDay(dayObj.day - 1);
      } else if (e.key === ']' && dayObj.day < TOTAL_DAYS) {
        e.preventDefault();
        onSelectDay(dayObj.day + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dayObj.day, onSelectDay]);

  const answeredCount = dayObj.quiz.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = dayObj.quiz.filter((q) => {
    const idx = answers[q.id];
    return idx !== undefined && q.options[idx]?.isCorrect;
  }).length;
  const currentQuizPct =
    dayObj.quiz.length > 0 ? Math.round((correctCount / dayObj.quiz.length) * 100) : 100;

  const handleCompleteDay = async () => {
    setSavingDay(true);
    try {
      await saveDayProgress({
        dayNumber: dayObj.day,
        completed: true,
        quizScore: answeredCount > 0 ? currentQuizPct : dayProgress?.quizScore ?? 100,
      });
    } finally {
      setSavingDay(false);
    }
  };

  const resetDayQuiz = () => {
    setAnswers((prev) => {
      const next = { ...prev };
      dayObj.quiz.forEach((q) => {
        delete next[q.id];
      });
      return next;
    });
  };

  const toggleNote = (id: string) => {
    setExpandedNotes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleRevealPhrase = (id: string) => {
    setRevealedSpanish((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <article className="space-y-10 pb-16">
      {/* Document Title + Notion-style Page Properties */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9B9A97]">
          <button
            type="button"
            onClick={() => onNavigateTab('roadmap')}
            className="inline-flex items-center gap-1 hover:text-[#1A1A1A] transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>
              Mes {dayObj.month} · Semana {dayObj.week}: {dayObj.weekTitle}
            </span>
          </button>
          <span className="font-mono">
            Día {dayObj.day} de {TOTAL_DAYS}
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="doc-h1 text-[28px] sm:text-[36px]">
            Día {dayObj.day}. {dayObj.title}
          </h1>
          <p className="text-[16px] text-[#6F6E69] leading-relaxed">{dayObj.subtitle}</p>
        </div>

        <DaySearch onSelectDay={onSelectDay} />
        <p className="text-sm text-[#6F6E69]">
          Semana {dayObj.week} · {remainingMinutes(dayObj.week, progressByDay)} min pendientes
        </p>

        {/* Page Properties Table */}
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-y-2 gap-x-6 border-y border-[#E9E9E7] py-3 text-[13px]">
          <div className="flex items-center gap-3">
            <dt className="text-[#9B9A97] w-20 shrink-0">Duración</dt>
            <dd className="text-[#37352F] font-medium">{dayObj.durationMin} min</dd>
          </div>
          <div className="flex items-center gap-3">
            <dt className="text-[#9B9A97] w-20 shrink-0">Tipo</dt>
            <dd>
              <span
                className={`inline-block rounded-[4px] px-2 py-0.5 text-xs font-medium ${kindBadge.cls}`}
              >
                {kindBadge.label}
              </span>
            </dd>
          </div>
          <div className="flex items-center gap-3">
            <dt className="text-[#9B9A97] w-20 shrink-0">Estado</dt>
            <dd>
              {dayProgress?.completed ? (
                <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#EDF3EC] px-2 py-0.5 text-xs font-medium text-[#2B6338]">
                  <Check className="h-3 w-3" />
                  Completado{dayProgress.quizScore ? ` · ${dayProgress.quizScore}%` : ''}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-[4px] bg-[#F1F1EF] px-2 py-0.5 text-xs font-medium text-[#6F6E69]">
                  Pendiente
                </span>
              )}
            </dd>
          </div>
        </dl>
      </header>

      {/* Section 1: Pareto Callout Block */}
      <section className="space-y-4">
        <h2 className="doc-h2 text-[20px]">1. {dayObj.paretoRuleTitle}</h2>
        <p className="text-[15px] text-[#37352F] leading-[1.68]">{dayObj.paretoRuleSummary}</p>

        <div className="callout-block p-5 space-y-2.5">
          <ul className="space-y-2.5 text-[14.5px] text-[#37352F] leading-[1.6]">
            {dayObj.paretoBullets.map((b, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="font-mono text-xs text-[#9B9A97] mt-1 shrink-0">
                  0{i + 1}
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="border-l-2 border-[#37352F] pl-4 py-0.5 text-[14px] text-[#5D5B54]">
          <strong className="font-semibold text-[#1A1A1A]">Puente desde el español: </strong>
          {dayObj.spanishLeverageNote}
        </div>
      </section>

      <hr className="border-[#E9E9E7]" />

      {/* Section 2: Phrases Document List */}
      <section className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-2">
          <div className="space-y-0.5">
            <h2 className="doc-h2 text-[20px]">
              2. {dayObj.kind === 'review' ? 'Frases clave para repasar' : 'Frases de hoy'} (
              {dayObj.phrases.length})
            </h2>
            <p className="text-xs text-[#9B9A97]">
              Voces nativas de Lisboa · Haz clic en cualquier palabra en portugués para abrir
              Wiktionary.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setHideSpanish((v) => !v);
              setRevealedSpanish({});
            }}
            aria-pressed={hideSpanish}
            className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer shrink-0 ${
              hideSpanish
                ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                : 'bg-white border-[#E3E2DF] text-[#5D5B54] hover:bg-[#F7F6F3] hover:text-[#1A1A1A]'
            }`}
          >
            {hideSpanish ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{hideSpanish ? 'Mostrar español' : 'Ocultar español'}</span>
          </button>
        </div>

        <div className="divide-y divide-[#E9E9E7] border-y border-[#E9E9E7]">
          {dayObj.phrases.map((ph) => {
            const isSaved = savedKeys.has(ph.id);
            const isShadowOpen = openShadowingId === ph.id;
            const isNoteOpen = Boolean(expandedNotes[ph.id]);
            const isSpanishVisible = !hideSpanish || Boolean(revealedSpanish[ph.id]);
            const reg = REGISTER_TAG[ph.register] || REGISTER_TAG.casual;

            return (
              <div key={ph.id} className="py-5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-block rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium ${reg.cls}`}
                      >
                        {reg.label}
                      </span>
                      <span className="text-[11px] text-[#9B9A97]">
                        {ph.speaker === 'duarte' ? 'Duarte' : 'Raquel'} · {ph.category}
                      </span>
                    </div>

                    <p className="text-[18px] font-semibold text-[#1A1A1A] leading-snug pt-0.5">
                      <PortugueseText text={ph.ptPt} />
                    </p>

                    {isSpanishVisible ? (
                      <p className="text-[14.5px] text-[#5D5B54]">
                        {ph.esMeaning}
                        {ph.literalEs ? (
                          <span className="text-[#9B9A97] italic"> — lit. “{ph.literalEs}”</span>
                        ) : null}
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleRevealPhrase(ph.id)}
                        className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#F7F6F3] border border-[#E9E9E7] px-2 py-0.5 text-[13px] text-[#6F6E69] hover:text-[#1A1A1A] hover:border-[#D3D1CB] transition cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        <span>Revelar significado en español</span>
                      </button>
                    )}

                    <div className="pt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[13px]">
                      <span className="font-medium text-[#1D5A8A]">{ph.spanishCue}</span>
                      <span className="font-mono text-[12px] text-[#9B9A97]">{ph.ipa}</span>
                    </div>
                  </div>

                  {/* Right Action Cluster */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 pt-0.5">
                    <AudioButton audioId={ph.audioId} compact />
                    <button
                      type="button"
                      onClick={() => setOpenShadowingId(isShadowOpen ? null : ph.id)}
                      aria-expanded={isShadowOpen}
                      className={`inline-flex items-center gap-1 rounded-[6px] border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                        isShadowOpen
                          ? 'bg-[#F7F6F3] border-[#37352F] text-[#1A1A1A]'
                          : 'bg-white border-[#E3E2DF] text-[#6F6E69] hover:bg-[#F7F6F3] hover:text-[#1A1A1A]'
                      }`}
                      title="Grabar y comparar tu voz"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>Voz</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void toggleSavePhrase({
                          phraseKey: ph.id,
                          ptPt: ph.ptPt,
                          esMeaning: ph.esMeaning,
                          pronunciationTip: `${ph.spanishCue} · ${ph.ipa}`,
                          category: ph.category,
                          audioId: ph.audioId,
                        })
                      }
                      aria-pressed={isSaved}
                      className={`inline-flex items-center justify-center rounded-[6px] border p-1.5 transition cursor-pointer ${
                        isSaved
                          ? 'bg-[#FBF3DB] border-[#E7D39B] text-[#855E14]'
                          : 'bg-white border-[#E3E2DF] text-[#9B9A97] hover:bg-[#F7F6F3] hover:text-[#1A1A1A]'
                      }`}
                      title={isSaved ? 'Guardada en Mi cuaderno' : 'Guardar en Mi cuaderno'}
                      aria-label={
                        isSaved ? 'Quitar frase de Mi cuaderno' : 'Guardar frase en Mi cuaderno'
                      }
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Notion Toggle for Context & PT-BR trap */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleNote(ph.id)}
                    aria-expanded={isNoteOpen}
                    className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#787774] hover:text-[#1A1A1A] transition cursor-pointer"
                  >
                    {isNoteOpen ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    <span>Cuándo usarla y trampa PT-BR</span>
                  </button>

                  {isNoteOpen && (
                    <div className="mt-2 ml-4 pl-3 border-l border-[#E3E2DF] space-y-1.5 text-[13.5px] text-[#5D5B54]">
                      <p>{ph.usageTip}</p>
                      {ph.brTrap && (
                        <p className="text-[#855E14]">
                          <strong className="font-medium">Ojo PT-BR / ES:</strong> {ph.brTrap}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {isShadowOpen && (
                  <ShadowingRecorder nativeAudioId={ph.audioId} phraseLabel={ph.ptPt} />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Active Check */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="doc-h2 text-[20px]">3. Comprobación rápida</h2>
          {answeredCount > 0 && (
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-[#6F6E69]">
                {correctCount}/{dayObj.quiz.length} ({currentQuizPct}%)
              </span>
              <button
                type="button"
                onClick={resetDayQuiz}
                className="btn-ghost inline-flex items-center gap-1 px-2 py-1 text-xs cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reintentar</span>
              </button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {dayObj.quiz.map((q, qIdx) => {
            const chosenIdx = answers[q.id];
            return (
              <div key={q.id} className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[15px] font-medium text-[#1A1A1A]">
                    {qIdx + 1}. {q.prompt}
                  </p>
                  {q.audioId && (
                    <AudioButton audioId={q.audioId} label="Escuchar pista" compact />
                  )}
                </div>

                <div className="space-y-1.5">
                  {q.options.map((opt, oIdx) => {
                    const isPicked = chosenIdx === oIdx;
                    const revealed = chosenIdx !== undefined;

                    let rowStyle =
                      'border-[#E9E9E7] bg-white text-[#37352F] hover:bg-[#F7F6F3]';
                    if (revealed) {
                      if (opt.isCorrect) {
                        rowStyle = 'border-[#BBDAC0] bg-[#EDF3EC] text-[#1F4A29]';
                      } else if (isPicked) {
                        rowStyle = 'border-[#EAC2C2] bg-[#FDEBEC] text-[#802322]';
                      } else {
                        rowStyle = 'border-[#F1F1EF] bg-white text-[#9B9A97]';
                      }
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                        }
                        className={`w-full text-left rounded-[6px] border px-3.5 py-2.5 text-[14px] transition cursor-pointer ${rowStyle}`}
                      >
                        <div className="font-medium">{opt.label}</div>
                        {revealed && (isPicked || opt.isCorrect) && (
                          <p className="mt-1 text-[13px] font-normal opacity-90">
                            {opt.explanation}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <hr className="border-[#E9E9E7]" />

      {/* Daily Mission + Footer Actions */}
      <footer className="space-y-4">
        <div className="callout-block p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#9B9A97]">
              Práctica recomendada del Día {dayObj.day}
            </p>
            <p className="text-[14px] text-[#37352F]">{dayObj.dailyChallenge}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {dayObj.recommendedTab && (
              <button
                type="button"
                onClick={() => onNavigateTab(dayObj.recommendedTab!)}
                className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-[13.5px] cursor-pointer"
              >
                <span>{dayObj.recommendedTabLabel || 'Abrir práctica'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}

            <button
              type="button"
              disabled={savingDay}
              onClick={() => void handleCompleteDay()}
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] cursor-pointer disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              <span>
                {savingDay
                  ? 'Guardando...'
                  : dayProgress?.completed
                  ? `Actualizar Día ${dayObj.day}`
                  : `Completar Día ${dayObj.day}`}
              </span>
            </button>
          </div>
        </div>

        {/* Clean Book-style Prev/Next Day Navigation */}
        <div className="flex items-center justify-between gap-3 pt-1 text-[13px]">
          {dayObj.day > 1 ? (
            <button
              type="button"
              onClick={() => {
                onSelectDay(dayObj.day - 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1.5 cursor-pointer"
              title="Día anterior ([)"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Día {dayObj.day - 1}</span>
              <kbd className="kbd-hint hidden sm:inline">[</kbd>
            </button>
          ) : (
            <span />
          )}

          {dayObj.day < TOTAL_DAYS ? (
            <button
              type="button"
              onClick={() => {
                onSelectDay(dayObj.day + 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 cursor-pointer"
              title="Día siguiente (])"
            >
              <span>Día {dayObj.day + 1}</span>
              <kbd className="kbd-hint hidden sm:inline">]</kbd>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateTab('roadmap')}
              className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 cursor-pointer"
            >
              <span>Ver mapa completo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </footer>
    </article>
  );
};
