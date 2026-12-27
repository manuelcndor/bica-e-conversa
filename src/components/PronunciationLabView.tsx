import React, { useCallback, useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Mic, Play, RefreshCw, Shuffle, Square } from 'lucide-react';
import { courseData } from '../data/curriculum';
import { useCourse } from '../context/CourseContext';
import { AudioButton } from './AudioButton';
import { ShadowingRecorder } from './ShadowingRecorder';
import { PortugueseText } from './PortugueseText';
import { playNativeAudio, stopCurrentAudio } from '../utils/audioEngine';

const SEGMENT_CLASS: Record<string, string> = {
  normal: 'text-[#16233B]',
  sh: 'bg-[#E8F0FA] text-[#13468F] font-semibold px-[3px] rounded-[4px]',
  mute: 'text-[#C4532D]/75 line-through decoration-[#C4532D]/60',
  closed: 'bg-[#FEF4D4] text-[#855307] font-semibold px-[3px] rounded-[4px]',
  dry: 'bg-[#E7F2EA] text-[#26613E] font-semibold px-[3px] rounded-[4px]',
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
    <article className="space-y-7 pb-20">
      <header className="lisboa-card overflow-hidden">
        <div className="azulejo-frieze" aria-hidden="true" />
        <div className="p-5 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <p className="editorial-kicker">Ajuste fonético · Oído y voz</p>
            <h1 className="doc-h1">
              Laboratorio <span className="whitespace-nowrap">PT-BR → PT-PT</span>
            </h1>
            <p className="text-[16.5px] text-[#5F5A4F] leading-relaxed">
              Escucha el contraste real entre voces de Brasil y Lisboa, identifica qué vocales se reducen
              y graba tu propia voz para ajustar el acento.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Modos del laboratorio"
            className="inline-flex flex-wrap items-center gap-1 rounded-[11px] bg-[#F3ECDD] p-1 border border-[#E5DAC2]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'compare'}
              onClick={() => {
                stopCurrentAudio();
                setMode('compare');
              }}
              className={`rounded-[8px] px-3.5 py-2 text-[14px] font-semibold transition cursor-pointer ${
                mode === 'compare'
                  ? 'bg-[#13468F] text-[#FFFDF8] shadow-xs'
                  : 'text-[#5F5A4F] hover:text-[#16233B]'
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
              className={`rounded-[8px] px-3.5 py-2 text-[14px] font-semibold transition cursor-pointer ${
                mode === 'ear'
                  ? 'bg-[#13468F] text-[#FFFDF8] shadow-xs'
                  : 'text-[#5F5A4F] hover:text-[#16233B]'
              }`}
            >
              Quiz ciego de oído
            </button>
          </div>
        </div>
      </header>

      {mode === 'compare' ? (
        <div className="space-y-5">
          {/* Compact Phonetic Legend */}
          <div className="callout-block px-4 py-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#4F4B42]">
            <span className="font-bold text-[#16233B]">Claves visuales:</span>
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

          {/* Porcelain Pronunciation Rule Cards */}
          <div className="space-y-4">
            {courseData.pronunciationPairs.map((pair) => {
              const isPracticed = practicedDrills.has(pair.id);
              const isRecOpen = openRecorderId === pair.id;

              return (
                <section key={pair.id} className="lisboa-card p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="editorial-kicker">{pair.ruleTag}</span>
                      <h2 className="doc-h2 text-[21px]">{pair.title}</h2>
                      <p className="text-[14px] text-[#5F5A4F]">{pair.esMeaning}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void markDrillPracticed(pair.id)}
                      aria-pressed={isPracticed}
                      className={`inline-flex items-center gap-1.5 rounded-[9px] border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        isPracticed
                          ? 'bg-[#E7F2EA] border-[#B6D7C0] text-[#26613E]'
                          : 'bg-[#FFFDF8] border-[#D4C6AB] text-[#5F5A4F] hover:bg-[#F3ECDD] hover:text-[#16233B]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{isPracticed ? 'Practicado' : 'Marcar practicado'}</span>
                    </button>
                  </div>

                  {/* Highlighted Sentence */}
                  <div className="space-y-1">
                    <p className="phrase">
                      {pair.highlightedSegments.map((seg, i) => (
                        <span key={i} className={SEGMENT_CLASS[seg.type]}>
                          {seg.text}
                        </span>
                      ))}
                    </p>
                    <p className="text-[14px] font-semibold text-azul">
                      {pair.spanishArticulation}
                    </p>
                  </div>

                  {/* Side-by-side Brasil vs Lisboa Contrast */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-[12px] border border-[#CFE2D4] bg-[#F2F8F4] p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#26613E]">Brasil (PT-BR)</span>
                        <span className="text-[#5F5A4F]">António</span>
                      </div>
                      <p className="phrase phrase-compact">
                        <PortugueseText text={pair.ptBrText} />
                      </p>
                      <p className="text-sm text-[#5F5A4F] break-words">{pair.ipaPtBr}</p>
                      <AudioButton
                        audioId={pair.audioBrId}
                        label="Escuchar Brasil"
                        variant="br"
                        showSlow={false}
                        compact
                      />
                    </div>

                    <div className="rounded-[12px] border border-[#C6DAF3] bg-[#F2F6FC] p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-azul">Portugal (PT-PT · Objetivo)</span>
                        <span className="text-[#5F5A4F]">
                          {pair.speaker === 'duarte' ? 'Duarte' : 'Raquel'}
                        </span>
                      </div>
                      <p className="phrase phrase-compact">
                        <PortugueseText text={pair.ptPtText} />
                      </p>
                      <p className="text-sm text-[#5F5A4F] break-words">{pair.ipaPtPt}</p>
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

                  <p className="text-[14px] text-[#4F4B42] border-l-3 border-[#E5A317] pl-3.5">
                    <strong className="font-semibold text-[#16233B]">Articulación: </strong>
                    {pair.mouthTip}
                  </p>

                  <div>
                    <button
                      type="button"
                      onClick={() => setOpenRecorderId(isRecOpen ? null : pair.id)}
                      aria-expanded={isRecOpen}
                      className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-azul hover:text-[#0D346E] cursor-pointer"
                    >
                      {isRecOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                      <Mic className="h-3.5 w-3.5 text-[#C4532D]" />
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
        /* Blind Ear Quiz Stage Card */
        <section className="lisboa-card p-6 sm:p-8 max-w-xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#5F5A4F] border-b border-[#EFE6D4] pb-3.5">
            <span>
              {earFinished
                ? `Ronda completada (${earDeck.length} pistas)`
                : `Pista ${earIdx + 1} de ${earDeck.length}`}
            </span>
            <div className="flex items-center gap-3">
              <span className="tabular-nums rounded-full bg-[#E8F0FA] px-2.5 py-0.5 text-azul">
                Aciertos: {earScore.hits}/{earScore.total}
                {accuracyPct !== null ? ` (${accuracyPct}%)` : ''}
              </span>
              <button
                type="button"
                onClick={shuffleEarDeck}
                className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs cursor-pointer"
                title="Mezclar pistas y reiniciar contador"
              >
                <Shuffle className="h-3 w-3" />
                <span>Mezclar</span>
              </button>
            </div>
          </div>

          {earFinished ? (
            <div className="rounded-[13px] bg-gradient-to-br from-[#E8F0FA] to-[#FEF4D4]/70 border border-[#C6DAF3] p-6 space-y-4">
              <div className="space-y-1">
                <p className="editorial-kicker text-azul">Resultado de la ronda</p>
                <h2 className="doc-h2 text-[28px]">
                  {earScore.hits}/{earDeck.length} ({accuracyPct ?? 0}%)
                </h2>
                <p className="text-[15px] text-[#4F4B42]">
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
                className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[14px] cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5 text-[#F6C13B]" />
                <span>Nueva ronda mezclada</span>
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <h2 className="doc-h2 text-[25px]">¿Portugal o Brasil?</h2>
                <p className="text-[15px] text-[#5F5A4F]">
                  Reproduce el audio sin mirar el texto. Escucha la terminación en SH, la reducción de
                  la vocal E y si T/D suena seca o palatalizada.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={toggleEarAudio}
                  aria-pressed={isPlayingEar}
                  className={`inline-flex items-center gap-2 rounded-[10px] border px-5 py-2.5 text-[14.5px] font-semibold transition cursor-pointer ${
                    isPlayingEar
                      ? 'bg-[#C4532D] border-[#C4532D] text-white'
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
                      <Play className="h-4 w-4 fill-current text-[#F6C13B]" />
                      <span>Reproducir audio</span>
                    </>
                  )}
                </button>

                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#8A8172]">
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
                  className={`rounded-[12px] border px-4 py-4 text-left transition cursor-pointer disabled:cursor-default ${
                    earPicked
                      ? currentEar.correctAccent === 'pt-PT'
                        ? 'border-[#9ACBA8] bg-[#E7F2EA] text-[#1B4A2E]'
                        : earPicked === 'pt-PT'
                        ? 'border-[#E7AE9C] bg-[#FCECE4] text-[#8E3216]'
                        : 'border-[#EFE6D4] text-[#8A8172]'
                      : 'border-[#D4C6AB] bg-[#FAF5EB]/70 hover:bg-[#E8F0FA] hover:border-[#13468F] text-[#16233B]'
                  }`}
                >
                  <div className="text-xs font-bold text-azul">PT-PT</div>
                  <div className="font-semibold text-[16px] mt-0.5">Portugal (Lisboa)</div>
                </button>

                <button
                  type="button"
                  disabled={earPicked !== null}
                  onClick={() => handleEarGuess('pt-BR')}
                  className={`rounded-[12px] border px-4 py-4 text-left transition cursor-pointer disabled:cursor-default ${
                    earPicked
                      ? currentEar.correctAccent === 'pt-BR'
                        ? 'border-[#9ACBA8] bg-[#E7F2EA] text-[#1B4A2E]'
                        : earPicked === 'pt-BR'
                        ? 'border-[#E7AE9C] bg-[#FCECE4] text-[#8E3216]'
                        : 'border-[#EFE6D4] text-[#8A8172]'
                      : 'border-[#D4C6AB] bg-[#FAF5EB]/70 hover:bg-[#E7F2EA] hover:border-[#26613E] text-[#16233B]'
                  }`}
                >
                  <div className="text-xs font-bold text-[#26613E]">PT-BR</div>
                  <div className="font-semibold text-[16px] mt-0.5">Brasil</div>
                </button>
              </div>

              {earPicked && (
                <div className="callout-block p-4 space-y-2">
                  <p className="text-[14.5px] font-bold text-[#16233B]">
                    {earPicked === currentEar.correctAccent ? 'Correcto. ' : 'Incorrecto. '}
                    Corresponde a{' '}
                    {currentEar.correctAccent === 'pt-PT'
                      ? 'Portugués de Portugal (Lisboa)'
                      : 'Portugués de Brasil'}
                    .
                  </p>
                  <p className="phrase phrase-compact">
                    “<PortugueseText text={currentEar.text} />”
                  </p>
                  <p className="text-xs font-medium text-[#5F5A4F]">{currentEar.ruleTag}</p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={nextEar}
                      className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-[#F6C13B]" />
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
