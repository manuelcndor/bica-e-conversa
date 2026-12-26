import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronRight } from 'lucide-react';
import { courseData, TOTAL_DAYS } from '../data/curriculum';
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

  const visibleWeeks = useMemo(() => {
    return courseData.weeks.filter((w) => {
      if (filter === 'm1') return w.month === 1;
      if (filter === 'm2') return w.month === 2;
      return true;
    });
  }, [filter]);

  const pct = Math.round((completedDays / TOTAL_DAYS) * 100);

  return (
    <article className="space-y-9 pb-16">
      {/* Header */}
      <header className="space-y-4">
        <div className="space-y-2">
          <h1 className="doc-h1">
            <span className="block font-sans text-base leading-normal tracking-normal font-medium text-[#6F6E69] mb-2">Plan de 2 meses</span>
            Portugués de Portugal
          </h1>
          <p className="text-[17px] text-[#6F6E69] leading-relaxed">
            60 micro-sesiones de 10 a 15 minutos distribuidas en 8 semanas: ritmo sostenible desde
            el español y PT-BR hacia cenas y cafés reales en Lisboa con Don Silvino y la señora.
          </p>
        </div>

        <DaySearch onSelectDay={onSelectDay} />

        {/* Page Properties Strip */}
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 gap-x-6 border-y border-[#E9E9E7] py-3.5 text-[13px]">
          <div>
            <dt className="text-[#9B9A97] text-[11.5px]">Progreso total</dt>
            <dd className="tabular-nums font-semibold text-[#1A1A1A] mt-0.5">
              {completedDays}/{TOTAL_DAYS} días ({pct}%)
            </dd>
          </div>
          <div>
            <dt className="text-[#9B9A97] text-[11.5px]">Mes 1 · Base PT-PT</dt>
            <dd className="tabular-nums font-medium text-[#37352F] mt-0.5">
              {month1Done}/30 días
            </dd>
          </div>
          <div>
            <dt className="text-[#9B9A97] text-[11.5px]">Mes 2 · Cultura y fluidez</dt>
            <dd className="tabular-nums font-medium text-[#37352F] mt-0.5">
              {month2Done}/30 días
            </dd>
          </div>
          <div>
            <dt className="text-[#9B9A97] text-[11.5px]">Práctica guardada</dt>
            <dd className="text-[#37352F] font-medium mt-0.5">
              {savedPhrases.length} frases · {dialogueAttempts.length} charlas
            </dd>
          </div>
        </dl>
      </header>

      {/* Recommended Next Session Callout */}
      <section className="callout-block p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#9B9A97]">
            {completedDays >= TOTAL_DAYS
              ? 'Curso completado'
              : `Siguiente sesión recomendada · Mes ${nextDayObj.month}, Semana ${nextDayObj.week}`}
          </p>
          <p className="doc-h2 text-[22px]">
            Día {nextDayObj.day}. {nextDayObj.title}
          </p>
          <p className="text-[13.5px] text-[#6F6E69]">
            {nextDayObj.durationMin} min · {nextDayObj.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectDay(nextDayObj.day)}
          className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] shrink-0 cursor-pointer self-start sm:self-center"
        >
          <span>{completedDays === 0 ? 'Empezar Día 1' : `Ir al Día ${nextDayObj.day}`}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {/* Filters + Expand/Collapse controls */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9E9E7]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2" role="tablist" aria-label="Filtrar ruta">
            {(
              [
                ['all', 'Todo (60 días)'],
                ['m1', 'Mes 1 (1–30)'],
                ['m2', 'Mes 2 (31–60)'],
                ['pending', 'Pendientes'],
                ['reviews', 'Repasos e hitos'],
              ] as [FilterMode, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => {
                  setFilter(key);
                  if (key === 'pending' || key === 'reviews') {
                    expandAllWeeks(true);
                  }
                }}
                className={`pb-2.5 text-[13.5px] font-medium whitespace-nowrap border-b-2 -mb-px transition cursor-pointer ${
                  filter === key
                    ? 'border-[#1A1A1A] text-[#1A1A1A]'
                    : 'border-transparent text-[#787774] hover:text-[#1A1A1A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pb-2 text-xs">
            <button
              type="button"
              onClick={() => expandAllWeeks(true)}
              className="btn-ghost px-2 py-1 text-xs cursor-pointer"
            >
              Expandir todo
            </button>
            <button
              type="button"
              onClick={() => expandAllWeeks(false)}
              className="btn-ghost px-2 py-1 text-xs cursor-pointer"
            >
              Plegar
            </button>
          </div>
        </div>

        {/* Weeks Accordion */}
        <div className="divide-y divide-[#E9E9E7] border-b border-[#E9E9E7]">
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

            return (
              <div key={wk.week} className="py-4">
                <button
                  type="button"
                  onClick={() => toggleWeek(wk.week)}
                  aria-expanded={isOpen}
                  className="w-full flex items-start justify-between gap-3 text-left group cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="mt-1 text-[#9B9A97] group-hover:text-[#1A1A1A]">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-nums text-[11.5px] text-[#9B9A97]">
                          Mes {wk.month} · Semana {wk.week} (Días {wk.startDay}–{wk.endDay})
                          {' · '}{remainingMinutes(wk.week, progressByDay)} min pendientes
                        </span>
                        {isWeekComplete && (
                          <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#EDF3EC] px-1.5 py-0.5 text-[11px] font-medium text-[#2B6338]">
                            <Check className="h-3 w-3" />
                            Completa
                          </span>
                        )}
                      </div>
                      <h2 className="doc-h2 text-[21px] mt-0.5 group-hover:text-[#2383E2] transition">
                        {wk.title}
                      </h2>
                      <p className="text-[13px] text-[#787774] mt-0.5">{wk.focus}</p>
                    </div>
                  </div>

                  <span className="tabular-nums text-xs text-[#6F6E69] shrink-0 pt-1">
                    {weekDoneCount}/{allWeekDays.length}
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-3 ml-6 divide-y divide-[#F1F1EF] border-t border-[#F1F1EF]">
                    {filteredDays.map((d) => {
                      const done = Boolean(progressByDay[d.day]?.completed);
                      const isRecommended = d.day === nextDayObj.day && !done;
                      return (
                        <button
                          key={d.day}
                          type="button"
                          onClick={() => onSelectDay(d.day)}
                          className="w-full py-2.5 px-2 -mx-2 rounded-[5px] flex items-center justify-between gap-3 text-left hover:bg-[#F7F6F3] transition cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`h-5 w-5 rounded-[4px] border flex items-center justify-center shrink-0 ${
                                done
                                  ? 'bg-[#EDF3EC] border-[#BBDAC0] text-[#2B6338]'
                                  : isRecommended
                                  ? 'border-[#1A1A1A] text-[#1A1A1A]'
                                  : 'border-[#E3E2DF] text-transparent'
                              }`}
                            >
                              <Check className="h-3 w-3" />
                            </span>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="tabular-nums text-xs text-[#9B9A97]">
                                  Día {d.day}
                                </span>
                                <span className="text-[16px] font-semibold text-[#1A1A1A]">
                                  {d.shortTitle}
                                </span>
                                {d.kind === 'review' && (
                                  <span className="rounded-[4px] bg-[#E7F3F8] px-1.5 py-0.5 text-[10.5px] font-medium text-[#1D5A8A]">
                                    Repaso
                                  </span>
                                )}
                                {d.kind === 'milestone' && (
                                  <span className="rounded-[4px] bg-[#FBF3DB] px-1.5 py-0.5 text-[10.5px] font-medium text-[#855E14]">
                                    Hito
                                  </span>
                                )}
                              </div>
                              <p className="text-[12.5px] text-[#787774] truncate">
                                {d.title}
                              </p>
                            </div>
                          </div>

                          <span className="tabular-nums text-[11.5px] text-[#9B9A97] shrink-0">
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
        </div>
      </section>

      {/* Quick Practice Links */}
      <section className="space-y-2.5">
        <h2 className="doc-h2 text-[16px]">Herramientas complementarias</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab('pronunciation')}
            className="text-left rounded-[6px] border border-[#E9E9E7] p-3.5 hover:bg-[#F7F6F3] transition cursor-pointer"
          >
            <p className="text-[13.5px] font-semibold text-[#1A1A1A]">
              Laboratorio <span className="whitespace-nowrap">PT-BR → PT-PT</span>
            </p>
            <p className="text-[12.5px] text-[#787774] mt-0.5">
              10 reglas con audio Brasil vs Lisboa y Quiz Ciego de Oído.
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('dialogues')}
            className="text-left rounded-[6px] border border-[#E9E9E7] p-3.5 hover:bg-[#F7F6F3] transition cursor-pointer"
          >
            <p className="text-[13.5px] font-semibold text-[#1A1A1A]">
              Simulador de charlas
            </p>
            <p className="text-[12.5px] text-[#787774] mt-0.5">
              4 escenas en Lisboa con Don Silvino y la señora.
            </p>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('phrasebook')}
            className="text-left rounded-[6px] border border-[#E9E9E7] p-3.5 hover:bg-[#F7F6F3] transition cursor-pointer"
          >
            <p className="text-[13.5px] font-semibold text-[#1A1A1A]">
              Mi cuaderno y Flashcards
            </p>
            <p className="text-[12.5px] text-[#787774] mt-0.5">
              Repaso activo espaciado de tus frases y palabras de Wiktionary.
            </p>
          </button>
        </div>
      </section>
    </article>
  );
};
