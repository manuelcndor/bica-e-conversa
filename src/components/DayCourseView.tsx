import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  Headphones,
  ListChecks,
  EyeOff,
  Mic,
  RotateCcw,
} from 'lucide-react';
import { courseData, TOTAL_DAYS } from '../data/curriculum';
import { Azulejo } from './Azulejo';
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
  respetuoso: { label: 'Respetuoso', cls: 'bg-[#E8F0FA] text-[#13468F] border border-[#C6DAF3]' },
  casual: { label: 'Casual', cls: 'bg-[#E7F2EA] text-[#26613E] border border-[#C2DEC9]' },
  tasca: { label: 'Café y tasca', cls: 'bg-[#FEF4D4] text-[#855307] border border-[#EDD184]' },
  sorpresa: { label: 'Cultural', cls: 'bg-[#FCECE4] text-[#A4381C] border border-[#F0C6B4]' },
};

const KIND_TAG: Record<string, { label: string; cls: string }> = {
  lesson: { label: 'Micro-lección', cls: 'bg-[#F3ECDD] text-[#5F5A4F] border border-[#E2D6BE]' },
  review: { label: 'Repaso espaciado', cls: 'bg-[#E8F0FA] text-[#13468F] border border-[#C6DAF3]' },
  milestone: { label: 'Hito mensual', cls: 'bg-[#FEF4D4] text-[#855307] border border-[#EDD184]' },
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
    <article className="space-y-8 pb-20">
      {/* Editorial Lesson Header Card */}
      <header className="lisboa-card overflow-hidden">
        <div className="azulejo-frieze" aria-hidden="true" />
        <div className="p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
            <button
              type="button"
              onClick={() => onNavigateTab('roadmap')}
              className="inline-flex items-center gap-1.5 font-semibold text-azul hover:underline cursor-pointer"
            >
              <ArrowLeft size={16} /> Volver a la ruta
            </button>
            <span className="text-[#5F5A4F] text-xs font-medium">
              Semana {dayObj.week} · {remainingMinutes(dayObj.week, progressByDay)} min pendientes
            </span>
          </div>

          <div className="flex items-center gap-3.5 text-sm text-[#5F5A4F]">
            <Azulejo
              size={48}
              tone={dayProgress?.completed ? 'completed' : dayObj.month === 2 ? 'terracota' : 'azul'}
            />
            <div>
              <p className="editorial-kicker">
                Día {dayObj.day} de {TOTAL_DAYS}
              </p>
              <p className="font-semibold text-[#16233B]">{dayObj.weekTitle}</p>
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="doc-h1">
              <span className="sr-only">Día {dayObj.day}. </span>
              {dayObj.title}
            </h1>
            <p className="text-[17px] text-[#5F5A4F] leading-relaxed">{dayObj.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF5EB] border border-[#E4D8BF] px-2.5 py-1 text-[#5F5A4F]">
              <Clock size={14} aria-hidden="true" className="text-azul" /> {dayObj.durationMin} min
            </span>
            <span className={`rounded-full px-2.5 py-1 ${kindBadge.cls}`}>{kindBadge.label}</span>
            {dayProgress?.completed ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F2EA] border border-[#B9DAC3] px-2.5 py-1 text-[#26613E]">
                <Check size={14} /> Completado{dayProgress.quizScore != null && ` · ${dayProgress.quizScore}%`}
              </span>
            ) : (
              <span className="rounded-full bg-[#FAF5EB] border border-[#E4D8BF] px-2.5 py-1 text-[#8A8172]">
                Pendiente
              </span>
            )}
          </div>

          <DaySearch onSelectDay={onSelectDay} />

          <nav
            aria-label="Secciones de la sesión"
            className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#EFE6D4]"
          >
            <a
              href="#frases"
              className="inline-flex items-center gap-2 rounded-[9px] bg-[#E8F0FA] hover:bg-[#DCE8F8] px-3.5 py-1.5 text-sm font-semibold text-azul transition"
            >
              <Headphones size={16} aria-hidden="true" /> Ir a las frases
            </a>
            <a
              href="#prueba"
              className="inline-flex items-center gap-2 rounded-[9px] bg-[#FCECE4] hover:bg-[#F8DFD3] px-3.5 py-1.5 text-sm font-semibold text-[#A4381C] transition"
            >
              <ListChecks size={16} aria-hidden="true" /> Ir a la prueba
            </a>
          </nav>
        </div>
      </header>

      {/* Section 1: Pareto Artisan Notebook Sheet */}
      <section className="lisboa-card p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#13468F] text-[#F6C13B] font-serif text-[17px] font-bold shrink-0">
            1
          </span>
          <h2 className="doc-h2 text-[24px] sm:text-[26px]">{dayObj.paretoRuleTitle}</h2>
        </div>

        <p className="text-[16px] text-[#2B3140] leading-[1.7]">{dayObj.paretoRuleSummary}</p>

        <div className="rounded-[12px] bg-[#FAF5EB] border border-[#E6DAC2] border-l-4 border-l-[#E5A317] p-5 space-y-3">
          <ul className="space-y-3 text-[15px] text-[#2B3140] leading-[1.6]">
            {dayObj.paretoBullets.map((b, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E8F0FA] font-serif text-[13px] font-bold text-azul shrink-0 mt-0.5">
                  0{i + 1}
                </span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[11px] bg-[#FCECE4]/65 border border-[#F0C8B8] px-4 py-3 text-[14.5px] text-[#4E2A1D]">
          <strong className="font-bold text-[#A4381C]">Puente desde el español: </strong>
          {dayObj.spanishLeverageNote}
        </div>
      </section>

      {/* Section 2: Porcelain Phrase Cards */}
      <section id="frases" tabIndex={-1} className="scroll-mt-20 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#C4532D] text-[#FFFDF8] font-serif text-[15px] font-bold shrink-0">
                2
              </span>
              <h2 className="doc-h2 text-[24px]">
                {dayObj.kind === 'review' ? 'Frases clave para repasar' : 'Frases de hoy'} (
                {dayObj.phrases.length})
              </h2>
            </div>
            <p className="text-xs text-[#6B6457]">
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
            className={`inline-flex items-center gap-1.5 rounded-[9px] border px-3 py-1.5 text-xs font-semibold transition cursor-pointer shrink-0 ${
              hideSpanish
                ? 'bg-[#13468F] border-[#13468F] text-[#FFFDF8]'
                : 'bg-[#FFFDF8] border-[#D4C6AB] text-[#4F4B42] hover:bg-[#F3ECDD] hover:text-[#16233B]'
            }`}
          >
            {hideSpanish ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>{hideSpanish ? 'Mostrar español' : 'Ocultar español'}</span>
          </button>
        </div>

        <div className="space-y-3.5">
          {dayObj.phrases.map((ph) => {
            const isSaved = savedKeys.has(ph.id);
            const isShadowOpen = openShadowingId === ph.id;
            const isNoteOpen = Boolean(expandedNotes[ph.id]);
            const isSpanishVisible = !hideSpanish || Boolean(revealedSpanish[ph.id]);
            const reg = REGISTER_TAG[ph.register] || REGISTER_TAG.casual;

            return (
              <div key={ph.id} className="lisboa-card p-5 space-y-3">
                <div className="flex flex-col gap-3">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${reg.cls}`}
                      >
                        {reg.label}
                      </span>
                      <span className="text-[12px] text-[#8A8172]">
                        {ph.speaker === 'duarte' ? 'Duarte' : 'Raquel'} · {ph.category}
                      </span>
                    </div>

                    <p className="phrase pt-1">
                      <PortugueseText text={ph.ptPt} />
                    </p>

                    {isSpanishVisible ? (
                      <p className="text-[16px] text-[#4F4B42]">
                        {ph.esMeaning}
                        {ph.literalEs ? (
                          <span className="text-[#8A8172] italic"> — lit. “{ph.literalEs}”</span>
                        ) : null}
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleRevealPhrase(ph.id)}
                        className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#FAF5EB] border border-[#E2D6BE] px-2.5 py-1 text-[13px] font-medium text-[#5F5A4F] hover:text-[#16233B] hover:border-[#13468F]/40 transition cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5 text-azul" />
                        <span>Revelar significado en español</span>
                      </button>
                    )}

                    <div className="pt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[13.5px]">
                      <span className="font-semibold text-azul">{ph.spanishCue}</span>
                      <span className="text-sm text-[#6B6457] break-words">{ph.ipa}</span>
                    </div>
                  </div>

                  {/* Phrase controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0 pt-1">
                    <AudioButton audioId={ph.audioId} compact />
                    <button
                      type="button"
                      onClick={() => setOpenShadowingId(isShadowOpen ? null : ph.id)}
                      aria-expanded={isShadowOpen}
                      className={`inline-flex items-center gap-1.5 rounded-[9px] border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                        isShadowOpen
                          ? 'bg-[#FCECE4] border-[#C4532D] text-[#A4381C]'
                          : 'bg-[#FFFDF8] border-[#D4C6AB] text-[#5F5A4F] hover:bg-[#F3ECDD] hover:text-[#16233B]'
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
                      className={`inline-flex items-center justify-center rounded-[9px] border p-1.5 transition cursor-pointer ${
                        isSaved
                          ? 'bg-[#FEF4D4] border-[#E5A317] text-[#855307]'
                          : 'bg-[#FFFDF8] border-[#D4C6AB] text-[#8A8172] hover:bg-[#F3ECDD] hover:text-[#16233B]'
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

                {/* Context & PT-BR trap Toggle */}
                <div className="pt-1 border-t border-[#F0E7D5]">
                  <button
                    type="button"
                    onClick={() => toggleNote(ph.id)}
                    aria-expanded={isNoteOpen}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6B6457] hover:text-azul transition cursor-pointer"
                  >
                    {isNoteOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 text-azul" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    <span>Cuándo usarla y trampa PT-BR</span>
                  </button>

                  {isNoteOpen && (
                    <div className="mt-2.5 ml-2 pl-3.5 border-l-2 border-[#E5A317] space-y-1.5 text-[14px] text-[#4F4B42]">
                      <p>{ph.usageTip}</p>
                      {ph.brTrap && (
                        <p className="text-[#855307] bg-[#FEF4D4]/70 rounded-[8px] px-3 py-1.5">
                          <strong className="font-semibold">Ojo PT-BR / ES:</strong> {ph.brTrap}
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
      <section id="prueba" tabIndex={-1} className="scroll-mt-20 lisboa-card p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#E5A317] text-[#16233B] font-serif text-[17px] font-bold shrink-0">
              3
            </span>
            <h2 className="doc-h2 text-[25px]">Comprobación rápida</h2>
          </div>

          {answeredCount > 0 && (
            <div className="flex items-center gap-3">
              <span className="tabular-nums rounded-full bg-[#E8F0FA] px-2.5 py-1 text-xs font-bold text-azul">
                {correctCount}/{dayObj.quiz.length} ({currentQuizPct}%)
              </span>
              <button
                type="button"
                onClick={resetDayQuiz}
                className="btn-ghost inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold cursor-pointer"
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
                  <p className="text-[15.5px] font-semibold text-[#16233B]">
                    {qIdx + 1}. {q.prompt}
                  </p>
                  {q.audioId && (
                    <AudioButton audioId={q.audioId} label="Escuchar pista" compact />
                  )}
                </div>

                <div className="space-y-2">
                  {q.options.map((opt, oIdx) => {
                    const isPicked = chosenIdx === oIdx;
                    const revealed = chosenIdx !== undefined;

                    let rowStyle =
                      'border-[#E4D8BF] bg-[#FAF5EB]/55 text-[#16233B] hover:bg-[#FFFDF8] hover:border-[#9BB9E3]';
                    if (revealed) {
                      if (opt.isCorrect) {
                        rowStyle = 'border-[#9ACBA8] bg-[#E7F2EA] text-[#1B4A2E]';
                      } else if (isPicked) {
                        rowStyle = 'border-[#E7AE9C] bg-[#FCECE4] text-[#8E3216]';
                      } else {
                        rowStyle = 'border-[#EFE6D4] bg-[#FFFDF8]/60 text-[#8A8172]';
                      }
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                        }
                        className={`w-full text-left rounded-[10px] border px-4 py-3 text-[14.5px] transition cursor-pointer ${rowStyle}`}
                      >
                        <div className="font-semibold">{opt.label}</div>
                        {revealed && (isPicked || opt.isCorrect) && (
                          <p className="mt-1 text-[13.5px] font-normal opacity-95">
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

      {/* Daily Mission + Prev/Next Book Navigation */}
      <footer className="space-y-4">
        <div className="rounded-[16px] border border-[#BFD3EE] bg-gradient-to-br from-[#E8F0FA] via-[#F4F8FD] to-[#FEF4D4]/65 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1">
            <p className="editorial-kicker text-azul">
              Práctica recomendada del Día {dayObj.day}
            </p>
            <p className="text-[15px] text-[#16233B] leading-relaxed">{dayObj.dailyChallenge}</p>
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
              <Check className="h-4 w-4 text-[#F6C13B]" />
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
        <div className="flex items-center justify-between gap-3 pt-1 text-[13.5px]">
          {dayObj.day > 1 ? (
            <button
              type="button"
              onClick={() => {
                onSelectDay(dayObj.day - 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 cursor-pointer"
              title="Día anterior ([)"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-azul" />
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
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 cursor-pointer"
              title="Día siguiente (])"
            >
              <span>Día {dayObj.day + 1}</span>
              <kbd className="hidden sm:inline rounded-[4px] bg-white/15 px-1.5 py-0.5 text-[11px] font-normal text-[#F6C13B]">
                ]
              </kbd>
              <ArrowRight className="h-3.5 w-3.5 text-[#F6C13B]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateTab('roadmap')}
              className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 cursor-pointer"
            >
              <span>Ver mapa completo</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#F6C13B]" />
            </button>
          )}
        </div>
      </footer>
    </article>
  );
};
