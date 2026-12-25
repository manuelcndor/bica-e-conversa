import React, { useMemo, useState } from 'react';
import { Bookmark, Search, X } from 'lucide-react';
import { courseData } from '../data/curriculum';
import { useCourse } from '../context/CourseContext';
import type { CulturalGem } from '../data/types';
import { AudioButton } from './AudioButton';
import { PortugueseText } from './PortugueseText';

const CATEGORIES: ('Todos' | CulturalGem['category'])[] = [
  'Todos',
  'Tondela & Beira Alta',
  'Aveiro & Ria',
  'Lisboa & Tascas',
  'Modismos Top',
  'Falsos Amigos',
  'Cultura & Humor',
];

const CAT_BADGE: Record<string, string> = {
  'Tondela & Beira Alta': 'bg-[#FDEBEC] text-[#9F2F2D]',
  'Aveiro & Ria': 'bg-[#E7F3F8] text-[#1D5A8A]',
  'Lisboa & Tascas': 'bg-[#FBF3DB] text-[#855E14]',
  'Modismos Top': 'bg-[#EDF3EC] text-[#2B6338]',
  'Falsos Amigos': 'bg-[#F1F1EF] text-[#37352F]',
  'Cultura & Humor': 'bg-[#F1F1EF] text-[#5D5B54]',
};

export const CulturalArsenalView: React.FC = () => {
  const { savedPhrases, toggleSavePhrase } = useCourse();
  const [selectedCat, setSelectedCat] = useState<'Todos' | CulturalGem['category']>('Todos');
  const [search, setSearch] = useState('');

  const savedKeys = new Set(savedPhrases.map((p) => p.phraseKey));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courseData.culturalGems.filter((gem) => {
      if (selectedCat !== 'Todos' && gem.category !== selectedCat) return false;
      if (!q) return true;
      return (
        gem.title.toLowerCase().includes(q) ||
        gem.ptPt.toLowerCase().includes(q) ||
        gem.esMeaning.toLowerCase().includes(q) ||
        gem.whyItSurprises.toLowerCase().includes(q)
      );
    });
  }, [selectedCat, search]);

  return (
    <article className="space-y-7 pb-16">
      <header className="space-y-4">
        <div className="space-y-2">
          <h1 className="doc-h1 text-[30px] sm:text-[38px]">
            Guía cultural y modismos
          </h1>
          <p className="text-[16px] text-[#6F6E69] leading-relaxed">
            Referencias de Tondela (Beira Alta), Aveiro y Lisboa, junto a modismos locales y falsos
            amigos del español.
          </p>
        </div>

        {/* Search + Notion underline filters */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="h-4 w-4 text-[#9B9A97] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Filtrar guía cultural"
                placeholder="Filtrar por Tondela, ovos moles, bacalhau, esquisito..."
                className="w-full h-9 rounded-[6px] border border-[#E3E2DF] bg-[#FAFAFA] pl-9 pr-8 text-[13.5px] text-[#1A1A1A] placeholder:text-[#9B9A97] focus:bg-white focus:border-[#2383E2] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpiar filtro"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[4px] p-1 text-[#9B9A97] hover:bg-[#EFEFED] hover:text-[#1A1A1A] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <span className="font-mono text-xs text-[#9B9A97]">
              {filtered.length} de {courseData.culturalGems.length}
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Categorías culturales"
            className="flex items-center gap-5 overflow-x-auto border-b border-[#E9E9E7]"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCat === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCat(cat)}
                  className={`pb-2.5 text-[13.5px] font-medium whitespace-nowrap border-b-2 -mb-px transition cursor-pointer ${
                    active
                      ? 'border-[#1A1A1A] text-[#1A1A1A]'
                      : 'border-transparent text-[#787774] hover:text-[#1A1A1A]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Clean Document Rows */}
      <div className="divide-y divide-[#E9E9E7] border-b border-[#E9E9E7]">
        {filtered.map((gem) => {
          const isSaved = savedKeys.has(gem.id);
          return (
            <section key={gem.id} className="py-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-block rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium ${
                        CAT_BADGE[gem.category] || 'bg-[#F1F1EF] text-[#37352F]'
                      }`}
                    >
                      {gem.category}
                    </span>
                    {gem.regionBadge && (
                      <span className="text-[11.5px] text-[#9B9A97]">
                        {gem.regionBadge}
                      </span>
                    )}
                  </div>
                  <h2 className="text-[14px] font-semibold text-[#6F6E69] pt-0.5">
                    {gem.title}
                  </h2>
                  <p className="text-[18px] font-semibold text-[#1A1A1A] leading-snug">
                    <PortugueseText text={gem.ptPt} />
                  </p>
                  <p className="text-[14.5px] text-[#5D5B54]">{gem.esMeaning}</p>
                  <div className="pt-0.5 flex flex-wrap items-baseline gap-x-3 text-[13px]">
                    <span className="font-medium text-[#1D5A8A]">{gem.spanishCue}</span>
                    <span className="font-mono text-[12px] text-[#9B9A97]">{gem.ipa}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <AudioButton audioId={gem.audioId} label="Frase" compact />
                  <button
                    type="button"
                    onClick={() =>
                      void toggleSavePhrase({
                        phraseKey: gem.id,
                        ptPt: gem.ptPt,
                        esMeaning: gem.esMeaning,
                        pronunciationTip: `${gem.spanishCue} · ${gem.ipa}`,
                        category: gem.category,
                        audioId: gem.audioId,
                      })
                    }
                    aria-pressed={isSaved}
                    className={`inline-flex items-center justify-center rounded-[6px] border p-1.5 transition cursor-pointer ${
                      isSaved
                        ? 'bg-[#FBF3DB] border-[#E7D39B] text-[#855E14]'
                        : 'bg-white border-[#E3E2DF] text-[#9B9A97] hover:bg-[#F7F6F3] hover:text-[#1A1A1A]'
                    }`}
                    title={isSaved ? 'Guardada en Mi cuaderno' : 'Guardar en Mi cuaderno'}
                    aria-label={isSaved ? 'Quitar frase de Mi cuaderno' : 'Guardar frase en Mi cuaderno'}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              <p className="text-[13.5px] text-[#5D5B54] leading-relaxed">
                <strong className="font-medium text-[#1A1A1A]">Contexto cultural: </strong>
                {gem.whyItSurprises}
              </p>

              <div className="callout-block px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-[14px] font-medium text-[#1A1A1A]">
                    “<PortugueseText text={gem.examplePt} />”
                  </p>
                  <p className="text-[13px] text-[#6F6E69]">{gem.exampleEs}</p>
                </div>
                <AudioButton
                  audioId={gem.exampleAudioId}
                  label="Ejemplo"
                  variant="subtle"
                  showSlow={false}
                  compact
                />
              </div>
            </section>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="py-10 text-center space-y-2">
          <p className="text-[14px] text-[#9B9A97]">No hay resultados para ese filtro.</p>
          {(search || selectedCat !== 'Todos') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCat('Todos');
              }}
              className="btn-secondary px-3 py-1.5 text-xs cursor-pointer"
            >
              Ver toda la guía
            </button>
          )}
        </div>
      )}
    </article>
  );
};
