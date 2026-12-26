import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Clock, Coffee, Play } from 'lucide-react';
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
    <article className="pb-16">
      <header className="cover pb-8 sm:pb-10 border-b border-[#E9E9E7]">
        <div>
          <div className="flex flex-wrap items-center justify-center min-[44rem]:justify-start gap-x-4 gap-y-1 text-[15px]">
            <span className="inline-flex items-center gap-2 font-semibold text-azul">
              <Coffee className="h-5 w-5" aria-hidden="true" />
              {finished ? 'Curso completado' : `Hoy, día ${nextDayObj.day}`}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#6F6E69]">
              <Clock className="h-4 w-4" aria-hidden="true" />
              {nextDayObj.durationMin} min
            </span>
          </div>
          <h1 lang="pt-PT" className={`doc-h1 ${phrase.ptPt.length > 46 ? 'long-phrase' : ''}`}>
            <PortugueseText text={phrase.ptPt} />
          </h1>
          <p className="text-[18px] leading-snug text-[#6F6E69] text-balance">{phrase.esMeaning}</p>
          <div className="cover-actions flex flex-wrap items-center justify-center min-[44rem]:justify-start gap-2 mt-6">
            <button
              type="button"
              onClick={() => onSelectDay(nextDayObj.day)}
              className="btn-primary px-3 sm:px-4 min-h-11 cursor-pointer"
            >
              {finished ? `Repasar día ${nextDayObj.day}` : `Empezar día ${nextDayObj.day}`}
            </button>
            <AudioButton audioId={phrase.audioId} variant="subtle" showSlow={false} />
          </div>
        </div>
        <img alt="" src="/lisboa.webp" width="900" height="720" fetchPriority="high" />
      </header>

      <section className="pt-7">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
          <h2 className="doc-h2 text-[32px]">Tu ruta de 60 días</h2>
          <details className="text-sm text-[#6F6E69] open:w-full">
            <summary className="cursor-pointer hover:text-azul">
              {completedDays} de {TOTAL_DAYS} días completados ({Math.round(completedDays / TOTAL_DAYS * 100)}%)
            </summary>
            <ul className="flex flex-wrap gap-x-6 gap-y-1 mt-2">
              <li>Mes 1 · Base PT-PT · {month1Done}/30 días</li>
              <li>Mes 2 · Cultura y fluidez · {month2Done}/30 días</li>
              <li>{savedPhrases.length} frases guardadas · {dialogueAttempts.length} charlas</li>
            </ul>
          </details>
        </div>

        <DaySearch onSelectDay={onSelectDay} />

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#E9E9E7] mt-4">
          <div className="flex flex-wrap gap-x-3 sm:gap-x-6 gap-y-1" role="group" aria-label="Filtrar ruta">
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
                className={`pb-2.5 text-sm sm:text-[15px] font-medium whitespace-nowrap border-b-2 -mb-px transition cursor-pointer ${
                  filter === key
                    ? 'border-azul text-azul'
                    : 'border-transparent text-[#6F6E69] hover:text-[#1A1A1A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pb-2">
            <button type="button" onClick={() => expandAllWeeks(true)}
              className="btn-ghost px-2 py-1 text-sm cursor-pointer">
              Expandir todo
            </button>
            <button type="button" onClick={() => expandAllWeeks(false)}
              className="btn-ghost px-2 py-1 text-sm cursor-pointer">
              Plegar
            </button>
          </div>
        </div>

        {/* Weeks Accordion */}
        <div className="divide-y divide-[#E9E9E7] border-b border-[#E9E9E7]">
          {finished && filter === 'pending' && (
            <p className="py-5">¡Has completado las 60 sesiones! Puedes volver a cualquier día desde «Todo».</p>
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

            return (
              <div key={wk.week} className="py-4">
                <button
                  type="button"
                  onClick={() => toggleWeek(wk.week)}
                  aria-expanded={isOpen}
                  className="w-full flex items-start justify-between gap-3 text-left group cursor-pointer"
                >
                  <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
                    <Azulejo size={42} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-nums text-[13px] text-[#6F6E69]">
                          <strong className="text-azul font-semibold">Semana {wk.week}</strong> · Días {wk.startDay}–{wk.endDay}
                          {' · '}{remainingMinutes(wk.week, progressByDay)} min pendientes
                        </span>
                        {isWeekComplete && (
                          <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#EDF3EC] px-1.5 py-0.5 text-[11px] font-medium text-[#2B6338]">
                            <Check className="h-3 w-3" />
                            Completa
                          </span>
                        )}
                      </div>
                      <span className="block doc-h2 text-[24px] mt-1 group-hover:text-azul transition">
                        {wk.title}
                      </span>
                      <p className="text-[15px] text-[#6F6E69] mt-0.5">{wk.focus}</p>
                    </div>
                  </div>

                  <span className="flex items-center gap-2 tabular-nums text-sm text-[#6F6E69] shrink-0 pt-1">
                    {weekDoneCount}/{allWeekDays.length}
                    {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-4 sm:ml-[58px] divide-y divide-[#F1F1EF] border-t border-[#F1F1EF]">
                    {filteredDays.map((d) => {
                      const done = Boolean(progressByDay[d.day]?.completed);
                      const isRecommended = d.day === nextDayObj.day && !done;
                      return (
                        <button
                          key={d.day}
                          type="button"
                          onClick={() => onSelectDay(d.day)}
                          className="w-full py-3 px-2 rounded-[5px] flex items-center justify-between gap-3 text-left hover:bg-[#F7F6F3] transition cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`h-5 w-5 rounded-[4px] border flex items-center justify-center shrink-0 ${
                                done
                                  ? 'bg-[#EDF3EC] border-[#BBDAC0] text-[#2B6338]'
                                  : isRecommended
                                  ? 'border-azul text-azul'
                                  : 'border-[#E3E2DF] text-transparent'
                              }`}
                            >
                              {isRecommended ? <Play className="h-2.5 w-2.5 fill-current" aria-label="Siguiente sesión" /> : <Check className="h-3 w-3" />}
                            </span>

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="tabular-nums text-sm text-[#6F6E69]">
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
                              <p className="text-[14px] text-[#6F6E69]">
                                {d.title}
                              </p>
                            </div>
                          </div>

                          <span className="tabular-nums text-[13px] text-[#6F6E69] shrink-0">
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
      <section className="space-y-2.5 mt-8">
        <h2 className="doc-h2 text-[24px]">Para practicar</h2>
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
