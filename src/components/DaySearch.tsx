import { Search } from 'lucide-react';
import { useState } from 'react';
import { courseData } from '../data/curriculum';
import type { LessonProgressDoc } from '../data/types';

export function remainingMinutes(week: number, progress: Record<number, Pick<LessonProgressDoc, 'completed'>>) {
  return courseData.days.reduce((minutes, day) =>
    day.week === week && !progress[day.day]?.completed ? minutes + day.durationMin : minutes, 0);
}

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
}

// Index learner-facing text once. Keep IDs, audio filenames and quiz answers out of previews.
const index = courseData.days.map(day => {
  const lines = [
    day.title, day.shortTitle, day.subtitle, day.paretoRuleTitle, day.paretoRuleSummary,
    ...day.paretoBullets, day.spanishLeverageNote, day.dailyChallenge,
    ...day.phrases.flatMap(p => [p.ptPt, p.esMeaning, p.brTrap, p.literalEs, p.usageTip, p.category]),
    ...day.quiz.map(q => q.prompt), day.weekTitle,
  ];
  return { day, lines: lines.flatMap(text => text ? [{ text, normalized: normalize(text) }] : []) };
});

export function DaySearch({ onSelectDay }: { onSelectDay: (day: number) => void }) {
  const [query, setQuery] = useState('');
  const term = normalize(query);
  const number = term.match(/^(?:dia\s*)?(\d+)$/)?.[1];
  const matches = !term ? [] : index.flatMap(({ day, lines }) => {
    if (number) return day.day === Number(number) ? [{ day, preview: '' }] : [];
    const match = lines.find(line => line.normalized.includes(term));
    return match ? [{ day, preview: match.text === day.title ? '' : match.text }] : [];
  });

  function jump(day: number) {
    setQuery('');
    onSelectDay(day);
  }

  return (
    <form role="search" onSubmit={event => {
      event.preventDefault();
      if (matches.length) jump(matches[0].day.day);
    }}>
      <div className="relative">
        <Search aria-hidden="true" className="absolute top-1/2 -translate-y-1/2 left-3 h-4 w-4 text-[#787774] pointer-events-none" />
        <input
          type="search"
          aria-label="Buscar día o tema en todo el curso"
          placeholder="Buscar día o tema…"
          className="w-full rounded-[6px] border border-[#E9E9E7] pl-9 pr-3 py-2 text-base focus:outline-[#37352F]"
          value={query}
          onChange={event => setQuery(event.target.value)}
          onKeyDown={event => { if (event.key === 'Escape') setQuery(''); }}
        />
      </div>
      <p role="status" className="text-xs text-[#6F6E69] empty:hidden mt-2">
        {term && (matches.length
          ? `${matches.length} ${matches.length === 1 ? 'resultado' : 'resultados'} en el curso`
          : 'Sin resultados. Prueba otro tema o un día del 1 al 60.')}
      </p>
      {matches.length > 0 && (
        <ul className="max-h-64 overflow-y-auto divide-y divide-[#E9E9E7]">
          {matches.map(({ day, preview }) => (
            <li key={day.day}>
              <button type="button" onClick={() => jump(day.day)}
                className="w-full text-left px-2 py-2 hover:bg-[#F7F6F3] focus-visible:outline-offset-[-2px] text-sm cursor-pointer">
                <span className="font-medium">Día {day.day} · {day.title}</span>
                {preview && <span className="block truncate text-xs text-[#6F6E69]">{preview}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
