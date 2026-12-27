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
  'Tondela & Beira Alta': 'bg-[#FCECE4] text-[#A4381C] border border-[#F0C6B4]',
  'Aveiro & Ria': 'bg-[#E8F0FA] text-[#13468F] border border-[#C6DAF3]',
  'Lisboa & Tascas': 'bg-[#FEF4D4] text-[#855307] border border-[#EDD184]',
  'Modismos Top': 'bg-[#E7F2EA] text-[#26613E] border border-[#C2DEC9]',
  'Falsos Amigos': 'bg-[#F3ECDD] text-[#4F4B42] border border-[#DDD0B6]',
  'Cultura & Humor': 'bg-[#F3ECDD] text-[#5F5A4F] border border-[#DDD0B6]',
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
    <article className="space-y-7 pb-20">
      <header className="lisboa-card overflow-hidden">
        <div className="azulejo-frieze" aria-hidden="true" />
        <div className="p-5 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <p className="editorial-kicker">Referencias locales y guiños culturales</p>
            <h1 className="doc-h1">Guía cultural y modismos</h1>
            <p className="text-[16.5px] text-[#5F5A4F] leading-relaxed">
              Referencias de Tondela (Beira Alta), Aveiro y Lisboa, junto a modismos locales y falsos
              amigos del español.
            </p>
          </div>

          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="h-4 w-4 text-azul/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Filtrar guía cultural"
                  placeholder="Filtrar por Tondela, ovos moles, bacalhau, esquisito..."
                  className="w-full h-10 rounded-[10px] border border-[#DDD0B6] bg-[#FAF5EB]/70 pl-10 pr-8 text-[14px] text-[#16233B] placeholder:text-[#8A8172] focus:bg-[#FFFDF8] focus:border-[#13468F] focus:outline-none transition"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Limpiar filtro"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-[6px] p-1 text-[#8A8172] hover:bg-[#EFE6D4] hover:text-[#16233B] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <span className="tabular-nums rounded-full bg-[#F3ECDD] px-2.5 py-1 text-xs font-semibold text-[#5F5A4F]">
                {filtered.length} de {courseData.culturalGems.length}
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Categorías culturales"
              className="flex flex-wrap items-center gap-1.5"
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
                    className={`rounded-full px-3 py-1 text-[13px] font-semibold whitespace-nowrap border transition cursor-pointer ${
                      active
                        ? 'bg-[#13468F] border-[#13468F] text-[#FFFDF8] shadow-xs'
                        : 'bg-[#FAF5EB] border-[#E4D8BF] text-[#5F5A4F] hover:bg-[#F3ECDD] hover:text-[#16233B]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Cultural Porcelain Cards */}
      <div className="space-y-4">
        {filtered.map((gem) => {
          const isSaved = savedKeys.has(gem.id);
          return (
            <section key={gem.id} className="lisboa-card p-5 sm:p-6 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        CAT_BADGE[gem.category] || 'bg-[#F3ECDD] text-[#4F4B42]'
                      }`}
                    >
                      {gem.category}
                    </span>
                    {gem.regionBadge && (
                      <span className="text-[12px] text-[#8A8172]">{gem.regionBadge}</span>
                    )}
                  </div>
                  <h2 className="doc-h2 text-[20px] pt-0.5">{gem.title}</h2>
                  <p className="phrase">
                    <PortugueseText text={gem.ptPt} />
                  </p>
                  <p className="text-[16px] text-[#4F4B42]">{gem.esMeaning}</p>
                  <div className="pt-0.5 flex flex-wrap items-baseline gap-x-3 text-[13.5px]">
                    <span className="font-semibold text-azul">{gem.spanishCue}</span>
                    <span className="text-sm text-[#6B6457] break-words">{gem.ipa}</span>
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

              <p className="text-[14px] text-[#4F4B42] leading-relaxed">
                <strong className="font-semibold text-[#A4381C]">Contexto cultural: </strong>
                {gem.whyItSurprises}
              </p>

              <div className="rounded-[11px] bg-[#FAF5EB] border border-[#E6DAC2] border-l-4 border-l-[#13468F] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="phrase phrase-compact">
                    “<PortugueseText text={gem.examplePt} />”
                  </p>
                  <p className="text-[13.5px] text-[#5F5A4F]">{gem.exampleEs}</p>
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
        <div className="lisboa-card py-10 text-center space-y-2.5">
          <p className="text-[14.5px] text-[#5F5A4F]">No hay resultados para ese filtro.</p>
          {(search || selectedCat !== 'Todos') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCat('Todos');
              }}
              className="btn-secondary px-3.5 py-1.5 text-xs cursor-pointer"
            >
              Ver toda la guía
            </button>
          )}
        </div>
      )}
    </article>
  );
};
