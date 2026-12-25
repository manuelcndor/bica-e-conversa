import React, { useCallback, useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Mic, Play, RefreshCw, Shuffle, Square } from 'lucide-react';
import { courseData } from '../data/curriculum';
import { useCourse } from '../context/CourseContext';
import { AudioButton } from './AudioButton';
import { ShadowingRecorder } from './ShadowingRecorder';
import { PortugueseText } from './PortugueseText';
import { playNativeAudio, stopCurrentAudio } from '../utils/audioEngine';

const SEGMENT_CLASS: Record<string, string> = {
  normal: 'text-[#1A1A1A]',
  sh: 'bg-[#E7F3F8] text-[#1D5A8A] font-semibold px-[2px] rounded-[3px]',
  mute: 'text-[#9F2F2D]/65 line-through decoration-[#9F2F2D]/50',
  closed: 'bg-[#FBF3DB] text-[#855E14] font-semibold px-[2px] rounded-[3px]',
  dry: 'bg-[#EDF3EC] text-[#2B6338] font-semibold px-[2px] rounded-[3px]',
};

interface EarQuizItem {
  id: string;
  audioId: string;
  correctAccent: 'pt-PT' | 'pt-BR';
  text: string;
  ruleTag: string;
}

function buildShuffledEarDeck(): EarQuizItem[] {
  const items: EarQuizItem[] = [];
  courseData.pronunciationPairs.forEach((p) => {
    items.push({
      id: `${p.id}_pt`,
      audioId: p.audioPtId,
      correctAccent: 'pt-PT',
      text: p.ptPtText,
      ruleTag: p.ruleTag,
    });
    items.push({
      id: `${p.id}_br`,
      audioId: p.audioBrId,
      correctAccent: 'pt-BR',
      text: p.ptBrText,
      ruleTag: p.ruleTag,
    });
  });
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export const PronunciationLabView: React.FC = () => {
  const { progressByDay, saveDayProgress, playingAudioId } = useCourse();
  const [mode, setMode] = useState<'compare' | 'ear'>('compare');
  const [openRecorderId, setOpenRecorderId] = useState<string | null>(null);
  const [earDeck, setEarDeck] = useState<EarQuizItem[]>(() => buildShuffledEarDeck());
  const [earIdx, setEarIdx] = useState(0);
  const [earPicked, setEarPicked] = useState<'pt-PT' | 'pt-BR' | null>(null);
  const [earScore, setEarScore] = useState({ hits: 0, total: 0 });
  const [earFinished, setEarFinished] = useState(false);

  const practicedDrills = new Set(progressByDay[1]?.completedDrills || []);
  const currentEar = earDeck[Math.min(earIdx, earDeck.length - 1)];
  const isPlayingEar = playingAudioId === currentEar.audioId;

  const handleEarGuess = useCallback(
    (guess: 'pt-PT' | 'pt-BR') => {
      if (earPicked || earFinished) return;
      setEarPicked(guess);
      const isHit = guess === currentEar.correctAccent;
      setEarScore((prev) => ({
        hits: prev.hits + (isHit ? 1 : 0),
        total: prev.total + 1,
      }));
    },
    [currentEar.correctAccent, earFinished, earPicked]
  );

  const nextEar = useCallback(() => {
    stopCurrentAudio();
    if (earIdx + 1 >= earDeck.length) {
      setEarFinished(true);
      setEarPicked(null);
    } else {
      setEarPicked(null);
      setEarIdx((i) => i + 1);
    }
  }, [earDeck.length, earIdx]);

  const shuffleEarDeck = useCallback(() => {
    stopCurrentAudio();
    setEarDeck(buildShuffledEarDeck());
    setEarIdx(0);
    setEarPicked(null);
    setEarScore({ hits: 0, total: 0 });
    setEarFinished(false);
  }, []);

  const toggleEarAudio = useCallback(() => {
    if (earFinished) return;
    if (isPlayingEar) {
      stopCurrentAudio();
    } else {
      void playNativeAudio(currentEar.audioId);
    }
  }, [currentEar.audioId, earFinished, isPlayingEar]);

  useEffect(() => {
    if (mode !== 'ear') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableElement(e.target) || document.querySelector('[role="dialog"]')) return;
      if (earFinished) {
        if (e.key === 'Enter') {
          e.preventDefault();
          shuffleEarDeck();
        }
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        toggleEarAudio();
      } else if (e.key === '1' && !earPicked) {
        e.preventDefault();
        handleEarGuess('pt-PT');
      } else if (e.key === '2' && !earPicked) {
        e.preventDefault();
        handleEarGuess('pt-BR');
      } else if ((e.key === 'Enter' || e.key === 'ArrowRight') && earPicked) {
        e.preventDefault();
        nextEar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [earFinished, earPicked, handleEarGuess, mode, nextEar, shuffleEarDeck, toggleEarAudio]);

  const markDrillPracticed = async (pairId: string) => {
    await saveDayProgress({
      dayNumber: 1,
      addDrillId: pairId,
    });
  };

  const accuracyPct =
    earScore.total > 0 ? Math.round((earScore.hits / earScore.total) * 100) : null;

  return (
    <article className="space-y-8 pb-16">
      <header className="space-y-4">
        <div className="space-y-2">
          <h1 className="doc-h1 text-[30px] sm:text-[38px]">
            Laboratorio PT-BR → PT-PT
          </h1>
          <p className="text-[16px] text-[#6F6E69] leading-relaxed">
            Escucha el contraste real entre voces de Brasil y Lisboa, identifica qué vocales se reducen
            y graba tu propia voz para ajustar el acento.
          </p>
        </div>

        {/* Underline Tabs (Notion style) */}
        <div role="tablist" aria-label="Modos del laboratorio" className="flex items-center gap-6 border-b border-[#E9E9E7]">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'compare'}
            onClick={() => {
              stopCurrentAudio();
              setMode('compare');
            }}
            className={`pb-2.5 text-[14px] font-medium border-b-2 -mb-px transition cursor-pointer ${
              mode === 'compare'
                ? 'border-[#1A1A1A] text-[#1A1A1A]'
                : 'border-transparent text-[#787774] hover:text-[#1A1A1A]'
            }`}
          >
            Comparador ({courseData.pronunciationPairs.length} reglas)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'ear'}
            onClick={() => {
              stopCurrentAudio();
              setMode('ear');
            }}
            className={`pb-2.5 text-[14px] font-medium border-b-2 -mb-px transition cursor-pointer ${
              mode === 'ear'
                ? 'border-[#1A1A1A] text-[#1A1A1A]'
                : 'border-transparent text-[#787774] hover:text-[#1A1A1A]'
            }`}
          >
            Quiz ciego de oído
          </button>
        </div>
      </header>

      {mode === 'compare' ? (
        <div className="space-y-6">
          {/* Compact Phonetic Legend */}
          <div className="callout-block px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-[#5D5B54]">
            <span className="font-semibold text-[#1A1A1A]">Claves visuales:</span>
            <span className="inline-flex items-center gap-1.5">
              <span className={SEGMENT_CLASS.sh}>s / z / j</span> SH o ZH lisboeta
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className={SEGMENT_CLASS.mute}>e</span> vocal casi muda
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className={SEGMENT_CLASS.dry}>t / d</span> seca (sin tchi/dji)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className={SEGMENT_CLASS.closed}>o / l</span> O→U o L oscura
            </span>
          </div>

          {/* Pairs separated by clean hairlines */}
          <div className="divide-y divide-[#E9E9E7] border-t border-[#E9E9E7]">
            {courseData.pronunciationPairs.map((pair) => {
              const isPracticed = practicedDrills.has(pair.id);
              const isRecOpen = openRecorderId === pair.id;

              return (
                <section key={pair.id} className="py-7 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-[#787774]">
                        {pair.ruleTag}
                      </span>
                      <h2 className="doc-h2 text-[19px]">{pair.title}</h2>
                      <p className="text-[13.5px] text-[#6F6E69]">{pair.esMeaning}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void markDrillPracticed(pair.id)}
                      aria-pressed={isPracticed}
                      className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                        isPracticed
                          ? 'bg-[#EDF3EC] border-[#C5DEC8] text-[#2B6338]'
                          : 'bg-white border-[#E3E2DF] text-[#6F6E69] hover:bg-[#F7F6F3] hover:text-[#1A1A1A]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{isPracticed ? 'Practicado' : 'Marcar practicado'}</span>
                    </button>
                  </div>

                  {/* Highlighted Sentence */}
                  <div className="space-y-1">
                    <p className="text-[20px] font-medium leading-relaxed tracking-[-0.01em]">
                      {pair.highlightedSegments.map((seg, i) => (
                        <span key={i} className={SEGMENT_CLASS[seg.type]}>
                          {seg.text}
                        </span>
                      ))}
                    </p>
                    <p className="text-[13.5px] font-medium text-[#1D5A8A]">
                      {pair.spanishArticulation}
                    </p>
                  </div>

                  {/* Clean Two-Column Comparison Table (No nested colored cards) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 border border-[#E9E9E7] rounded-[6px] divide-y md:divide-y-0 md:divide-x divide-[#E9E9E7]">
                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#2B6338]">
                          Brasil (PT-BR)
                        </span>
                        <span className="text-[#9B9A97]">António</span>
                      </div>
                      <p className="text-[14.5px] text-[#37352F]">
                        <PortugueseText text={pair.ptBrText} />
                      </p>
                      <p className="font-mono text-[11.5px] text-[#9B9A97]">
                        {pair.ipaPtBr}
                      </p>
                      <AudioButton
                        audioId={pair.audioBrId}
                        label="Escuchar Brasil"
                        variant="br"
                        showSlow={false}
                        compact
                      />
                    </div>

                    <div className="p-4 space-y-2.5 bg-[#FAFAFA]">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1A1A1A]">
                          Portugal (PT-PT · Objetivo)
                        </span>
                        <span className="text-[#9B9A97]">
                          {pair.speaker === 'duarte' ? 'Duarte' : 'Raquel'}
                        </span>
                      </div>
                      <p className="text-[14.5px] font-medium text-[#1A1A1A]">
                        <PortugueseText text={pair.ptPtText} />
                      </p>
                      <p className="font-mono text-[11.5px] text-[#9B9A97]">
                        {pair.ipaPtPt}
                      </p>
                      <AudioButton
                        audioId={pair.audioPtId}
                        slowAudioId={pair.audioPtSlowId}
                        label="Escuchar Lisboa"
                        variant="pt"
                        showSlow
                        compact
                      />
                    </div>
                  </div>

                  <p className="text-[13.5px] text-[#5D5B54] border-l-2 border-[#E3E2DF] pl-3">
                    <strong className="font-medium text-[#1A1A1A]">Articulación: </strong>
                    {pair.mouthTip}
                  </p>

                  <div>
                    <button
                      type="button"
                      onClick={() => setOpenRecorderId(isRecOpen ? null : pair.id)}
                      aria-expanded={isRecOpen}
                      className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6F6E69] hover:text-[#1A1A1A] cursor-pointer"
                    >
                      {isRecOpen ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                      <Mic className="h-3.5 w-3.5" />
                      <span>Practicar grabando mi voz</span>
                    </button>

                    {isRecOpen && (
                      <ShadowingRecorder
                        nativeAudioId={pair.audioPtId}
                        phraseLabel={pair.ptPtText}
                      />
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        /* Blind Ear Quiz */
        <section className="max-w-xl space-y-6 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#787774] border-b border-[#E9E9E7] pb-3">
            <span>
              {earFinished
                ? `Ronda completada (${earDeck.length} pistas)`
                : `Pista ${earIdx + 1} de ${earDeck.length}`}
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono">
                Aciertos: {earScore.hits}/{earScore.total}
                {accuracyPct !== null ? ` (${accuracyPct}%)` : ''}
              </span>
              <button
                type="button"
                onClick={shuffleEarDeck}
                className="btn-secondary inline-flex items-center gap-1 px-2 py-1 text-xs cursor-pointer"
                title="Mezclar pistas y reiniciar contador"
              >
                <Shuffle className="h-3 w-3" />
                <span>Mezclar</span>
              </button>
            </div>
          </div>

          {earFinished ? (
            <div className="callout-block p-6 space-y-4">
              <div className="space-y-1">
                <p className="font-mono text-xs text-[#787774]">Resultado de la ronda</p>
                <h2 className="doc-h2 text-[24px]">
                  {earScore.hits}/{earDeck.length} ({accuracyPct ?? 0}%)
                </h2>
                <p className="text-[14.5px] text-[#5D5B54]">
                  {(accuracyPct ?? 0) >= 85
                    ? 'Tu oído ya distingue con claridad las vocales cerradas y la SH lisboeta.'
                    : (accuracyPct ?? 0) >= 65
                    ? 'Buen progreso. Vuelve a prestar atención a las T/D secas y la vocal E reducida.'
                    : 'Repasa el comparador y vuelve a lanzar una ronda mezclada para afinar el oído.'}
                </p>
              </div>
              <button
                type="button"
                onClick={shuffleEarDeck}
                className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Nueva ronda mezclada</span>
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <h2 className="doc-h2 text-[22px]">¿Portugal o Brasil?</h2>
                <p className="text-[14.5px] text-[#6F6E69]">
                  Reproduce el audio sin mirar el texto. Escucha la terminación en SH, la reducción de
                  la vocal E y si T/D suena seca o palatalizada.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={toggleEarAudio}
                  aria-pressed={isPlayingEar}
                  className={`inline-flex items-center gap-2 rounded-[6px] border px-5 py-2.5 text-[14px] font-medium transition cursor-pointer ${
                    isPlayingEar
                      ? 'bg-[#2383E2] border-[#2383E2] text-white'
                      : 'btn-primary'
                  }`}
                >
                  {isPlayingEar ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" />
                      <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
                        <span className="w-[2px] h-3 bg-current audio-bar" style={{ animationDelay: '0ms' }} />
                        <span className="w-[2px] h-3 bg-current audio-bar" style={{ animationDelay: '160ms' }} />
                        <span className="w-[2px] h-3 bg-current audio-bar" style={{ animationDelay: '320ms' }} />
                      </span>
                      <span>Detener audio</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      <span>Reproducir audio</span>
                    </>
                  )}
                </button>

                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#9B9A97]">
                  <kbd className="kbd-hint">R</kbd> audio
                  <kbd className="kbd-hint ml-1">1</kbd> PT-PT
                  <kbd className="kbd-hint ml-1">2</kbd> PT-BR
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={earPicked !== null}
                  onClick={() => handleEarGuess('pt-PT')}
                  className={`rounded-[6px] border px-4 py-4 text-left transition cursor-pointer disabled:cursor-default ${
                    earPicked
                      ? currentEar.correctAccent === 'pt-PT'
                        ? 'border-[#BBDAC0] bg-[#EDF3EC] text-[#1F4A29]'
                        : earPicked === 'pt-PT'
                        ? 'border-[#EAC2C2] bg-[#FDEBEC] text-[#802322]'
                        : 'border-[#F1F1EF] text-[#9B9A97]'
                      : 'border-[#E3E2DF] bg-white hover:bg-[#F7F6F3] text-[#1A1A1A]'
                  }`}
                >
                  <div className="font-mono text-xs text-[#9B9A97]">PT-PT</div>
                  <div className="font-semibold text-[15px] mt-0.5">Portugal (Lisboa)</div>
                </button>

                <button
                  type="button"
                  disabled={earPicked !== null}
                  onClick={() => handleEarGuess('pt-BR')}
                  className={`rounded-[6px] border px-4 py-4 text-left transition cursor-pointer disabled:cursor-default ${
                    earPicked
                      ? currentEar.correctAccent === 'pt-BR'
                        ? 'border-[#BBDAC0] bg-[#EDF3EC] text-[#1F4A29]'
                        : earPicked === 'pt-BR'
                        ? 'border-[#EAC2C2] bg-[#FDEBEC] text-[#802322]'
                        : 'border-[#F1F1EF] text-[#9B9A97]'
                      : 'border-[#E3E2DF] bg-white hover:bg-[#F7F6F3] text-[#1A1A1A]'
                  }`}
                >
                  <div className="font-mono text-xs text-[#9B9A97]">PT-BR</div>
                  <div className="font-semibold text-[15px] mt-0.5">Brasil</div>
                </button>
              </div>

              {earPicked && (
                <div className="callout-block p-4 space-y-2">
                  <p className="text-[14px] font-semibold text-[#1A1A1A]">
                    {earPicked === currentEar.correctAccent ? 'Correcto. ' : 'Incorrecto. '}
                    Corresponde a{' '}
                    {currentEar.correctAccent === 'pt-PT'
                      ? 'Portugués de Portugal (Lisboa)'
                      : 'Portugués de Brasil'}
                    .
                  </p>
                  <p className="text-[15px] text-[#37352F]">
                    “<PortugueseText text={currentEar.text} />”
                  </p>
                  <p className="text-xs text-[#787774]">{currentEar.ruleTag}</p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={nextEar}
                      className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>
                        {earIdx + 1 >= earDeck.length ? 'Ver resultado' : 'Siguiente pista'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </article>
  );
};
