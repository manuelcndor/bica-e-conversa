import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Coffee,
  MessageSquare,
  Mic,
  Play,
} from 'lucide-react';
import { courseData, TOTAL_DAYS } from '../data/curriculum';
import { AudioButton } from './AudioButton';
import { PortugueseText } from './PortugueseText';
import { Azulejo } from './Azulejo';
import { DaySearch, remainingMinutes } from './DaySearch';
import { useCourse } from '../context/CourseContext';

interface CourseRoadmapViewProps {
  onSelectDay: (day: number) => void;
  onNavigateTab: (
    tab: 'roadmap' | 'plan' | 'pronunciation' | 'dialogues' | 'arsenal' | 'phrasebook'
  ) => void;
}

type FilterMode = 'all' | 'm1' | 'm2' | 'pending' | 'reviews';

export const CourseRoadmapView: React.FC<CourseRoadmapViewProps> = ({
  onSelectDay,
  onNavigateTab,
}) => {
  const { progressByDay, savedPhrases, dialogueAttempts } = useCourse();
  const [filter, setFilter] = useState<FilterMode>('all');
  const [expandedWeeks, setExpandedWeeks] = useState<Record<number, boolean>>({
    1: true,
    2: false,
    3: false,
    4: false,
    5: false,
    6: false,
    7: false,
    8: false,
  });

  const completedDays = useMemo(
    () =>
      courseData.days.filter((d) => Boolean(progressByDay[d.day]?.completed)).length,
    [progressByDay]
  );

  const nextDayObj = useMemo(() => {
    const firstPending = courseData.days.find((d) => !progressByDay[d.day]?.completed);
    return firstPending || courseData.days[courseData.days.length - 1];
  }, [progressByDay]);

  const month1Done = useMemo(
    () =>
      courseData.days
        .filter((d) => d.month === 1 && progressByDay[d.day]?.completed)
        .length,
    [progressByDay]
  );
  const month2Done = useMemo(
    () =>
      courseData.days
        .filter((d) => d.month === 2 && progressByDay[d.day]?.completed)
        .length,
    [progressByDay]
  );

  const toggleWeek = (weekNum: number) => {
    setExpandedWeeks((prev) => ({ ...prev, [weekNum]: !prev[weekNum] }));
  };

  const expandAllWeeks = (open: boolean) => {
    const next: Record<number, boolean> = {};
    courseData.weeks.forEach((w) => {
      next[w.week] = open;
    });
    setExpandedWeeks(next);
  };

  const jumpToWeek = (weekNum: number) => {
    setFilter('all');
    setExpandedWeeks((prev) => ({ ...prev, [weekNum]: true }));
    const el = document.getElementById(`semana-${weekNum}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const visibleWeeks = useMemo(() => {
    return courseData.weeks.filter((w) => {
      if (filter === 'm1') return w.month === 1;
      if (filter === 'm2') return w.month === 2;
      return true;
    });
  }, [filter]);

  const phrase = nextDayObj.phrases[0];
  const finished = completedDays === TOTAL_DAYS;

  return (
    <article className="pb-20 space-y-9">
      {/* Sunlit Lisbon Postcard Hero */}
      <header className="cover-card">
        <div className="azulejo-frieze" aria-hidden="true" />
        <div className="cover px-6 sm:px-9 py-7 sm:py-9">
          <div>
            <div className="flex flex-wrap items-center justify-center min-[44rem]:justify-start gap-2 text-[14px]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCECE4] border border-[#F0C8B8] px-3 py-0.5 font-semibold text-[#A4381C]">
                <Coffee className="h-4 w-4" aria-hidden="true" />
                {finished ? 'Curso completado' : `Hoy, día ${nextDayObj.day}`}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF4D4] border border-[#EED286] px-2.5 py-0.5 text-[13px] font-medium text-[#7A5106]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {nextDayObj.durationMin} min
              </span>
            </div>

            <h1 lang="pt-PT" className={`doc-h1 ${phrase.ptPt.length > 46 ? 'long-phrase' : ''}`}>
              <PortugueseText text={phrase.ptPt} />
            </h1>

            <p className="text-[18px] leading-snug text-[#5F5A4F] text-balance">
              {phrase.esMeaning}
            </p>

            <div className="cover-actions flex flex-wrap items-center justify-center min-[44rem]:justify-start gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => onSelectDay(nextDayObj.day)}
                className="btn-primary px-4 sm:px-5 min-h-11 inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{finished ? `Repasar día ${nextDayObj.day}` : `Empezar día ${nextDayObj.day}`}</span>
                <ArrowRight className="h-4 w-4 text-[#F6C13B]" aria-hidden="true" />
              </button>
              <AudioButton audioId={phrase.audioId} variant="subtle" showSlow={false} />
            </div>
          </div>

          <img alt="" src="/lisboa.webp" width="900" height="720" fetchPriority="high" />
        </div>
      </header>

      {/* Interactive 8-Week Ceramic Progress Mosaic */}
      <section aria-label="Progreso por semana" className="lisboa-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="editorial-kicker">Cuaderno de viaje · 8 semanas</p>
            <h2 className="doc-h2 text-[24px] sm:text-[27px] mt-0.5">Tu ruta de 60 días</h2>
          </div>

          <details className="text-sm text-[#5F5A4F] open:w-full">
            <summary className="cursor-pointer font-semibold text-azul hover:text-[#0D346E]">
              {completedDays} de {TOTAL_DAYS} días completados ({Math.round((completedDays / TOTAL_DAYS) * 100)}%)
            </summary>
            <ul className="flex flex-wrap gap-x-6 gap-y-1.5 mt-2.5 pt-2.5 border-t border-[#EAE0CC] text-[13.5px]">
              <li>Mes 1 · Base PT-PT · <strong className="text-[#16233B]">{month1Done}/30 días</strong></li>
              <li>Mes 2 · Cultura y fluidez · <strong className="text-[#16233B]">{month2Done}/30 días</strong></li>
              <li>
                <strong className="text-[#16233B]">{savedPhrases.length}</strong> frases guardadas ·{' '}
                <strong className="text-[#16233B]">{dialogueAttempts.length}</strong> charlas
              </li>
            </ul>
          </details>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {courseData.weeks.map((wk) => {
            const weekDays = courseData.days.filter((d) => d.week === wk.week);
            const done = weekDays.filter((d) => progressByDay[d.day]?.completed).length;
            const pct = Math.round((done / weekDays.length) * 100);
            const complete = done === weekDays.length;
            const isCurrent = nextDayObj.week === wk.week && !finished;
            return (
              <button
                key={wk.week}
                type="button"
                onClick={() => jumpToWeek(wk.week)}
                title={`Semana ${wk.week}: ${wk.title} (${done}/${weekDays.length})`}
                className={`rounded-[11px] border p-2 text-left transition cursor-pointer ${
                  complete
                    ? 'bg-[#E7F2EA] border-[#B6D7C0] hover:border-[#26613E]'
                    : isCurrent
                    ? 'bg-[#E8F0FA] border-[#9BB9E3] shadow-xs'
                    : 'bg-[#FAF5EB] border-[#E6DCC6] hover:bg-[#F3ECDD] hover:border-[#C9B796]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-[11px] font-bold tabular-nums ${complete ? 'text-[#26613E]' : isCurrent ? 'text-azul' : 'text-[#5F5A4F]'}`}>
                    S{wk.week}
                  </span>
                  <span className="text-[10.5px] tabular-nums text-[#8A8172]">
                    {done}/{weekDays.length}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#E6DCC6]/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      complete ? 'bg-[#26613E]' : 'bg-[#13468F]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <DaySearch onSelectDay={onSelectDay} />

        {/* Warm Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-[11px] bg-[#F3ECDD] p-1 border border-[#E5DAC2]"
            role="group"
            aria-label="Filtrar ruta"
          >
            {(
              [
                ['all', 'Todo'],
                ['m1', 'Mes 1'],
                ['m2', 'Mes 2'],
                ['pending', 'Pendientes'],
                ['reviews', 'Repasos'],
              ] as [FilterMode, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                aria-label={key === 'reviews' ? 'Repasos e hitos' : undefined}
                onClick={() => {
                  setFilter(key);
                  if (key === 'pending' || key === 'reviews') expandAllWeeks(true);
                }}
                className={`rounded-[8px] px-3 py-1.5 text-[13.5px] font-semibold whitespace-nowrap transition cursor-pointer ${
                  filter === key
                    ? 'bg-[#13468F] text-[#FFFDF8] shadow-xs'
                    : 'text-[#5F5A4F] hover:text-[#16233B] hover:bg-[#FFFDF8]/70'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => expandAllWeeks(true)}
              className="btn-ghost px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Expandir todo
            </button>
            <button
              type="button"
              onClick={() => expandAllWeeks(false)}
              className="btn-ghost px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
            >
              Plegar
            </button>
          </div>
        </div>
      </section>

      {/* Weeks Porcelain Cards */}
      <section className="space-y-3.5">
        {finished && filter === 'pending' && (
          <div className="lisboa-card p-6 text-center space-y-2 bg-[#E7F2EA]/50 border-[#BDDAC6]">
            <p className="font-serif text-[20px] font-semibold text-[#16233B]">
              ¡Has completado las 60 sesiones! Puedes volver a cualquier día desde «Todo».
            </p>
          </div>
        )}

        {visibleWeeks.map((wk) => {
          const allWeekDays = courseData.days.filter((d) => d.week === wk.week);
          const weekDoneCount = allWeekDays.filter(
            (d) => progressByDay[d.day]?.completed
          ).length;

          const filteredDays = allWeekDays.filter((d) => {
            if (filter === 'pending') return !progressByDay[d.day]?.completed;
            if (filter === 'reviews') return d.kind !== 'lesson';
            return true;
          });

          if (filteredDays.length === 0) return null;

          const isOpen = Boolean(expandedWeeks[wk.week]);
          const isWeekComplete = weekDoneCount === allWeekDays.length;
          const isMonth2 = wk.month === 2;

          return (
            <div
              key={wk.week}
              id={`semana-${wk.week}`}
              className={`lisboa-card scroll-mt-20 overflow-hidden ${
                isOpen ? 'border-[#CBD8EC]' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => toggleWeek(wk.week)}
                aria-expanded={isOpen}
                className="w-full p-4 sm:p-5 flex items-start justify-between gap-3 text-left group hover:bg-[#FAF5EB]/55 transition cursor-pointer"
              >
                <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                  <Azulejo
                    size={44}
                    tone={isWeekComplete ? 'completed' : isMonth2 ? 'terracota' : 'azul'}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums text-[12.5px] text-[#5F5A4F]">
                        <strong className={isMonth2 ? 'text-[#C4532D]' : 'text-azul'}>
                          Semana {wk.week}
                        </strong>{' '}
                        · Días {wk.startDay}–{wk.endDay} · {remainingMinutes(wk.week, progressByDay)} min pendientes
                      </span>
                      {isWeekComplete && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F2EA] border border-[#B9DAC3] px-2 py-0.5 text-[11px] font-semibold text-[#26613E]">
                          <Check className="h-3 w-3" />
                          Completa
                        </span>
                      )}
                    </div>
                    <span className="block doc-h2 text-[22px] sm:text-[24px] mt-0.5 group-hover:text-azul transition">
                      {wk.title}
                    </span>
                    <p className="text-[14.5px] text-[#5F5A4F] mt-0.5">{wk.focus}</p>
                  </div>
                </div>

                <span className="flex items-center gap-2 tabular-nums text-xs font-semibold text-[#5F5A4F] bg-[#F3ECDD] rounded-full px-2.5 py-1 shrink-0 mt-1">
                  {weekDoneCount}/{allWeekDays.length}
                  {isOpen ? <ChevronDown size={15} className="text-azul" /> : <ChevronRight size={15} />}
                </span>
              </button>

              {isOpen && (
                <div className="px-3 sm:px-5 pb-4 pt-2 border-t border-[#EFE6D4] bg-[#FAF5EB]/40 space-y-1.5">
                  {filteredDays.map((d) => {
                    const done = Boolean(progressByDay[d.day]?.completed);
                    const isRecommended = d.day === nextDayObj.day && !done;
                    return (
                      <button
                        key={d.day}
                        type="button"
                        onClick={() => onSelectDay(d.day)}
                        className={`w-full py-3 px-3.5 rounded-[11px] border flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                          isRecommended
                            ? 'bg-[#FFFDF8] border-[#9BB9E3] shadow-[0_3px_12px_-6px_rgba(19,70,143,0.3)]'
                            : 'bg-[#FFFDF8]/85 border-transparent hover:bg-[#FFFDF8] hover:border-[#DFD3BC]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`h-6 w-6 rounded-[7px] border flex items-center justify-center shrink-0 ${
                              done
                                ? 'bg-[#E7F2EA] border-[#B6D7C0] text-[#26613E]'
                                : isRecommended
                                ? 'bg-[#13468F] border-[#13468F] text-[#F6C13B]'
                                : 'bg-[#FAF5EB] border-[#D8CBB1] text-transparent'
                            }`}
                          >
                            {isRecommended ? (
                              <Play className="h-3 w-3 fill-current" aria-label="Siguiente sesión" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                          </span>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="tabular-nums text-xs font-bold uppercase tracking-wide text-azul">
                                Día {d.day}
                              </span>
                              <span className="text-[15.5px] font-semibold text-[#16233B]">
                                {d.shortTitle}
                              </span>
                              {d.kind === 'review' && (
                                <span className="rounded-full bg-[#E8F0FA] px-2 py-0.5 text-[10.5px] font-semibold text-azul">
                                  Repaso
                                </span>
                              )}
                              {d.kind === 'milestone' && (
                                <span className="rounded-full bg-[#FEF4D4] px-2 py-0.5 text-[10.5px] font-semibold text-[#855307]">
                                  Hito
                                </span>
                              )}
                            </div>
                            <p className="text-[13.5px] text-[#5F5A4F] mt-0.5">{d.title}</p>
                          </div>
                        </div>

                        <span className="tabular-nums text-[12.5px] font-medium text-[#8A8172] shrink-0">
                          {d.durationMin}m
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Three Lisbon Practice Studio Cards */}
      <section className="space-y-3.5 pt-2">
        <div>
          <p className="editorial-kicker">Talleres de inmersión</p>
          <h2 className="doc-h2 text-[26px]">Para practicar</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => onNavigateTab('pronunciation')}
            className="lisboa-card lisboa-card-interactive text-left p-5 space-y-2.5 cursor-pointer relative overflow-hidden"
          >
            <div className="h-1 w-12 rounded-full bg-[#C4532D]" aria-hidden="true" />
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#FCECE4] text-[#C4532D]">
                <Mic className="h-4 w-4" />
              </span>
              <p className="text-[15px] font-bold text-[#16233B]">
                Laboratorio <span className="whitespace-nowrap">PT-BR → PT-PT</span>
              </p>
            </div>
            <p className="text-[13.5px] text-[#5F5A4F] leading-relaxed">
              10 reglas con audio Brasil vs Lisboa y Quiz Ciego de Oído.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('dialogues')}
            className="lisboa-card lisboa-card-interactive text-left p-5 space-y-2.5 cursor-pointer relative overflow-hidden"
          >
            <div className="h-1 w-12 rounded-full bg-[#13468F]" aria-hidden="true" />
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#E8F0FA] text-azul">
                <MessageSquare className="h-4 w-4" />
              </span>
              <p className="text-[15px] font-bold text-[#16233B]">
                Simulador de charlas
              </p>
            </div>
            <p className="text-[13.5px] text-[#5F5A4F] leading-relaxed">
              4 escenas en Lisboa con Don Silvino, la señora y tu profesor privado.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('phrasebook')}
            className="lisboa-card lisboa-card-interactive text-left p-5 space-y-2.5 cursor-pointer relative overflow-hidden"
          >
            <div className="h-1 w-12 rounded-full bg-[#E5A317]" aria-hidden="true" />
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#FEF4D4] text-[#855307]">
                <Bookmark className="h-4 w-4" />
              </span>
              <p className="text-[15px] font-bold text-[#16233B]">
                Mi cuaderno y Flashcards
              </p>
            </div>
            <p className="text-[13.5px] text-[#5F5A4F] leading-relaxed">
              Repaso activo espaciado de tus frases y palabras de Wiktionary.
            </p>
          </button>
        </div>
      </section>
    </article>
  );
};
