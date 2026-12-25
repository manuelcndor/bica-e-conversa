import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, Plus, RotateCw, Trash2 } from 'lucide-react';
import { useCourse } from '../context/CourseContext';
import { CopyPhrasebook } from './CopyPhrasebook';
import type { SavedPhraseDoc } from '../data/types';
import { AudioButton } from './AudioButton';
import { PortugueseText } from './PortugueseText';
import { playNativeAudio, stopCurrentAudio } from '../utils/audioEngine';

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export const PhrasebookView: React.FC = () => {
  const {
    user,
    savedPhrases,
    dialogueAttempts,
    playingAudioId,
    addCustomPhrase,
    updatePhraseMastery,
    deleteSavedPhrase,
    signIn,
  } = useCourse();

  const [subView, setSubView] = useState<'list' | 'flashcards' | 'new'>('list');
  const [onlyLearning, setOnlyLearning] = useState(false);
  const [direction, setDirection] = useState<'es-pt' | 'pt-es'>('es-pt');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [ptPt, setPtPt] = useState('');
  const [esMeaning, setEsMeaning] = useState('');
  const [category, setCategory] = useState('Cena en Lisboa');
  const [pronunciationTip, setPronunciationTip] = useState('');
  const [personalNote, setPersonalNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const masteredCount = savedPhrases.filter((p) => p.mastery === 'mastered').length;
  const learningCount = savedPhrases.length - masteredCount;

  const filteredPhrases = useMemo(
    () => (onlyLearning ? savedPhrases.filter((p) => p.mastery !== 'mastered') : savedPhrases),
    [onlyLearning, savedPhrases]
  );

  // Freeze membership, not documents: live updates can reorder the list or change mastery.
  const [roundKeys, setRoundKeys] = useState<string[] | null>(null);
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState(false);
  const flashcardDeck = useMemo(() => {
    if (!roundKeys) return filteredPhrases;
    const byKey = new Map(savedPhrases.map(p => [p.phraseKey, p]));
    return roundKeys.flatMap(key => byKey.get(key) ?? []);
  }, [roundKeys, filteredPhrases, savedPhrases]);

  function startRound(phrases: SavedPhraseDoc[]) {
    stopCurrentAudio();
    setRoundKeys(phrases.length ? phrases.map(p => p.phraseKey) : null);
    setCardIndex(0);
    setFlipped(false);
    setGradeError(false);
  }

  // If the initial snapshot arrives after the learner opens Flashcards, start with that deck.
  useEffect(() => {
    if (subView === 'flashcards' && !roundKeys && filteredPhrases.length) {
      setRoundKeys(filteredPhrases.map(p => p.phraseKey));
    }
  }, [subView, roundKeys, filteredPhrases]);

  const activeCard = flashcardDeck[cardIndex];
  const missed = flashcardDeck.filter(p => p.mastery !== 'mastered');

  const goPrevCard = useCallback(() => {
    if (grading) return;
    stopCurrentAudio();
    setFlipped(false);
    setGradeError(false);
    setCardIndex(i => Math.max(0, i - 1));
  }, [grading]);

  const goNextCard = useCallback(() => {
    stopCurrentAudio();
    setFlipped(false);
    setGradeError(false);
    setCardIndex(i => i + 1);
  }, []);

  const handleToggleMasteryCard = useCallback(async () => {
    if (!activeCard?.id || grading) return;
    const nextMastery = activeCard.mastery === 'mastered' ? 'learning' : 'mastered';
    setGrading(true);
    try {
      if (await updatePhraseMastery(activeCard.id, nextMastery)) goNextCard();
      else setGradeError(true);
    } catch {
      setGradeError(true);
    } finally {
      setGrading(false);
    }
  }, [activeCard, grading, goNextCard, updatePhraseMastery]);

  useEffect(() => {
    if (subView !== 'flashcards' || !activeCard || grading) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableElement(e.target) || document.querySelector('[role="dialog"]')) return;
      if (e.key === ' ') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrevCard();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNextCard();
      } else if ((e.key === 'r' || e.key === 'R') && activeCard.audioId) {
        e.preventDefault();
        if (playingAudioId === activeCard.audioId) {
          stopCurrentAudio();
        } else {
          void playNativeAudio(activeCard.audioId);
        }
      } else if ((e.key === 'm' || e.key === 'M') && activeCard.id) {
        e.preventDefault();
        void handleToggleMasteryCard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCard, grading, goNextCard, goPrevCard, handleToggleMasteryCard, playingAudioId, subView]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ptPt.trim() || !esMeaning.trim()) return;
    setSubmitting(true);
    try {
      const ok = await addCustomPhrase({
        ptPt,
        esMeaning,
        category,
        pronunciationTip,
        personalNote,
      });
      if (ok) {
        setPtPt('');
        setEsMeaning('');
        setPronunciationTip('');
        setPersonalNote('');
        setSubView('list');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const showingPortugueseFront = direction === 'pt-es';
  const showPortugueseFace = showingPortugueseFront ? !flipped : flipped;

  return (
    <article className="space-y-8 pb-16">
      <header className="space-y-4">
        <div className="space-y-2">
          <h1 className="doc-h1 text-[30px] sm:text-[38px]">Mi cuaderno de frases</h1>
          <p className="text-[16px] text-[#6F6E69] leading-relaxed">
            Frases guardadas para repasar antes de ver a tus amigos, tarjetas activas y registro de
            simulaciones.
          </p>
        </div>

        <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#6F6E69]">
          <div>
            Guardadas: <strong className="text-[#1A1A1A]">{savedPhrases.length}</strong>
          </div>
          <div>
            En repaso: <strong className="text-[#855E14]">{learningCount}</strong>
          </div>
          <div>
            Dominadas: <strong className="text-[#2B6338]">{masteredCount}</strong>
          </div>
          <div>
            Charlas completadas:{' '}
            <strong className="text-[#1A1A1A]">{dialogueAttempts.length}</strong>
          </div>
          {!user && (
            <button
              type="button"
              onClick={() => void signIn()}
              className="text-[#2383E2] font-medium hover:underline cursor-pointer"
            >
              Iniciar sesión con Google para sincronizar
            </button>
          )}
        </dl>

        {/* Notion Underline Sub-tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9E9E7]">
          <div role="tablist" aria-label="Secciones del cuaderno" className="flex items-center gap-6">
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'list'}
              onClick={() => setSubView('list')}
              className={`pb-2.5 text-[14px] font-medium border-b-2 -mb-px transition cursor-pointer ${
                subView === 'list'
                  ? 'border-[#1A1A1A] text-[#1A1A1A]'
                  : 'border-transparent text-[#787774] hover:text-[#1A1A1A]'
              }`}
            >
              Frases ({savedPhrases.length})
            </button>
            <button
              type="button"
              role="tab"
              disabled={grading}
              aria-selected={subView === 'flashcards'}
              onClick={() => {
                setSubView('flashcards');
                startRound(filteredPhrases);
              }}
              className={`pb-2.5 text-[14px] font-medium border-b-2 -mb-px transition cursor-pointer ${
                subView === 'flashcards'
                  ? 'border-[#1A1A1A] text-[#1A1A1A]'
                  : 'border-transparent text-[#787774] hover:text-[#1A1A1A]'
              }`}
            >
              Flashcards
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subView === 'new'}
              onClick={() => setSubView('new')}
              className={`pb-2.5 inline-flex items-center gap-1 text-[14px] font-medium border-b-2 -mb-px transition cursor-pointer ${
                subView === 'new'
                  ? 'border-[#1A1A1A] text-[#1A1A1A]'
                  : 'border-transparent text-[#787774] hover:text-[#1A1A1A]'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Añadir nota</span>
            </button>
          </div>

          {subView !== 'new' && savedPhrases.length > 0 && (
            <button
              type="button"
              disabled={grading}
              aria-pressed={onlyLearning}
              onClick={() => {
                setOnlyLearning(!onlyLearning);
                if (subView === 'flashcards') {
                  startRound(onlyLearning ? savedPhrases : savedPhrases.filter(p => p.mastery === 'learning'));
                }
              }}
              className={`mb-2 inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                onlyLearning
                  ? 'bg-[#FBF3DB] border-[#E7D39B] text-[#855E14]'
                  : 'bg-white border-[#E3E2DF] text-[#6F6E69] hover:bg-[#F7F6F3] hover:text-[#1A1A1A]'
              }`}
            >
              <span>Solo en repaso ({learningCount})</span>
            </button>
          )}
        </div>
        {subView === 'list' && filteredPhrases.length > 0 && (
          <CopyPhrasebook phrases={filteredPhrases} />
        )}
      </header>

      {subView === 'flashcards' && (
        <section className="max-w-xl space-y-5">
          {activeCard ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9B9A97]">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[#37352F]">
                    {cardIndex + 1} / {flashcardDeck.length}
                  </span>
                  <span>{activeCard.category}</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDirection((d) => (d === 'es-pt' ? 'pt-es' : 'es-pt'));
                    setFlipped(false);
                  }}
                  className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-xs cursor-pointer"
                  title="Cambiar dirección de la tarjeta"
                >
                  <ArrowLeftRight className="h-3 w-3" />
                  <span>{direction === 'es-pt' ? 'ES → PT-PT' : 'PT-PT → ES'}</span>
                </button>
              </div>

              <div
                onClick={() => setFlipped((f) => !f)}
                className="min-h-[224px] rounded-[8px] border border-[#E3E2DF] bg-[#FAFAFA] hover:bg-[#F7F6F3] p-8 flex flex-col items-center justify-center text-center gap-3 cursor-pointer transition select-none"
              >
                {!showPortugueseFace ? (
                  <>
                    <span className="text-xs text-[#9B9A97]">
                      {!flipped
                        ? 'Español — clic o Espacio para ver en portugués de Portugal'
                        : 'Español'}
                    </span>
                    <p className="text-[21px] font-semibold text-[#1A1A1A] leading-snug">
                      {activeCard.esMeaning}
                    </p>
                    {activeCard.personalNote && (
                      <p className="text-[13px] text-[#787774]">{activeCard.personalNote}</p>
                    )}
                  </>
                ) : (
                  <>
                    <span className="text-xs text-[#2B6338] font-medium">
                      {!flipped
                        ? 'Português de Portugal — clic o Espacio para ver en español'
                        : 'Português de Portugal'}
                    </span>
                    <p className="text-[23px] font-semibold text-[#1A1A1A] leading-snug">
                      <PortugueseText text={activeCard.ptPt} />
                    </p>
                    {activeCard.pronunciationTip && (
                      <p className="font-mono text-xs text-[#6F6E69]">
                        {activeCard.pronunciationTip}
                      </p>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={grading || cardIndex === 0}
                  onClick={goPrevCard}
                  className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs cursor-pointer"
                  aria-label="Tarjeta anterior"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Anterior</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Voltear</span>
                </button>

                {activeCard.audioId && (
                  <AudioButton audioId={activeCard.audioId} label="Escuchar" compact />
                )}

                {activeCard.id && (
                  <button
                    type="button"
                    disabled={grading}
                    onClick={() => void handleToggleMasteryCard()}
                    className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5 text-[#2B6338]" />
                    <span>
                      {activeCard.mastery === 'mastered' ? 'Volver a repasar' : 'Marcar dominada'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={grading}
                  onClick={goNextCard}
                  className="btn-primary inline-flex items-center gap-1 px-3.5 py-1.5 text-xs cursor-pointer ml-auto"
                >
                  <span>{cardIndex + 1 === flashcardDeck.length ? 'Terminar' : 'Siguiente'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {gradeError && <p role="alert">No se pudo guardar el cambio. Vuelve a intentarlo.</p>}
              <p className="text-xs text-[#6F6E69]">
                Al avanzar sin marcar, la frase sigue {activeCard.mastery === 'mastered' ? 'dominada' : 'en repaso'}.
              </p>
              <div className="hidden sm:flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#9B9A97] pt-1">
                <span>
                  <kbd className="kbd-hint">Espacio</kbd> voltear
                </span>
                <span>
                  <kbd className="kbd-hint">←</kbd> <kbd className="kbd-hint">→</kbd> navegar
                </span>
                {activeCard.audioId && (
                  <span>
                    <kbd className="kbd-hint">R</kbd> audio
                  </span>
                )}
                <span>
                  <kbd className="kbd-hint">M</kbd> dominada
                </span>
              </div>
            </>
          ) : flashcardDeck.length > 0 ? (
            <div className="space-y-3 border-y border-[#E9E9E7] py-5">
              <h2 className="doc-h2 text-lg">Ronda terminada</h2>
              <p role="status" className="text-sm">
                Dominadas: {flashcardDeck.length - missed.length} · En repaso: {missed.length}
              </p>
              <div className="flex flex-wrap gap-2">
                {missed.length > 0 && (
                  <button type="button" className="btn-primary px-3 py-2 text-sm cursor-pointer"
                    onClick={() => startRound(missed)}>
                    Repasar solo las falladas
                  </button>
                )}
                <button type="button" className="btn-secondary px-3 py-2 text-sm cursor-pointer"
                  onClick={() => startRound(flashcardDeck)}>
                  Repetir ronda
                </button>
              </div>
            </div>
          ) : savedPhrases.length > 0 && onlyLearning ? (
            <div className="callout-block p-6 space-y-3 text-[14px] text-[#5D5B54]">
              <p className="font-medium text-[#1A1A1A]">
                Ya marcaste todas tus frases como dominadas.
              </p>
              <button
                type="button"
                onClick={() => { setOnlyLearning(false); startRound(savedPhrases); }}
                className="btn-secondary px-3 py-1.5 text-xs cursor-pointer"
              >
                Repasar todas ({savedPhrases.length})
              </button>
            </div>
          ) : (
            <p className="text-[14px] text-[#787774]">
              Guarda primero algunas frases desde las lecciones o la Guía Cultural para repasarlas en
              modo Flashcards.
            </p>
          )}
        </section>
      )}

      {subView === 'new' && (
        <form onSubmit={(e) => void handleAdd(e)} className="max-w-lg space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="phrase-pt" className="block text-xs font-medium text-[#6F6E69]">
              Frase en portugués de Portugal *
            </label>
            <input
              id="phrase-pt"
              type="text"
              required
              maxLength={240}
              value={ptPt}
              onChange={(e) => setPtPt(e.target.value)}
              placeholder="Ej: Que saudades de comer ovos moles!"
              className="w-full h-10 rounded-[6px] border border-[#D3D1CB] px-3 text-[14px] text-[#1A1A1A] focus:border-[#2383E2] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="phrase-es" className="block text-xs font-medium text-[#6F6E69]">
              Significado en español *
            </label>
            <input
              id="phrase-es"
              type="text"
              required
              maxLength={240}
              value={esMeaning}
              onChange={(e) => setEsMeaning(e.target.value)}
              placeholder="Ej: Qué ganas de comer ovos moles"
              className="w-full h-10 rounded-[6px] border border-[#D3D1CB] px-3 text-[14px] text-[#1A1A1A] focus:border-[#2383E2] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="phrase-cat" className="block text-xs font-medium text-[#6F6E69]">
                Categoría
              </label>
              <input
                id="phrase-cat"
                type="text"
                maxLength={60}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 rounded-[6px] border border-[#D3D1CB] px-3 text-[14px] text-[#1A1A1A] focus:border-[#2383E2] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="phrase-tip" className="block text-xs font-medium text-[#6F6E69]">
                Guía de pronunciación (opcional)
              </label>
              <input
                id="phrase-tip"
                type="text"
                maxLength={300}
                value={pronunciationTip}
                onChange={(e) => setPronunciationTip(e.target.value)}
                placeholder="saudád'sh d' kumêr óvuzh mól'sh"
                className="w-full h-10 rounded-[6px] border border-[#D3D1CB] px-3 text-[14px] text-[#1A1A1A] focus:border-[#2383E2] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="phrase-note" className="block text-xs font-medium text-[#6F6E69]">
              Nota personal (opcional)
            </label>
            <textarea
              id="phrase-note"
              rows={2}
              maxLength={400}
              value={personalNote}
              onChange={(e) => setPersonalNote(e.target.value)}
              placeholder="Contexto para recordar cuándo usarla"
              className="w-full rounded-[6px] border border-[#D3D1CB] p-3 text-[14px] text-[#1A1A1A] focus:border-[#2383E2] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary px-4 py-2 text-[13.5px] cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Guardando...' : 'Guardar en Mi cuaderno'}
          </button>
        </form>
      )}

      {subView === 'list' && (
        <div className="space-y-10">
          <section>
            {savedPhrases.length === 0 ? (
              <div className="callout-block p-6 text-[14px] text-[#6F6E69] space-y-2">
                <p className="font-medium text-[#1A1A1A]">Tu cuaderno todavía está vacío.</p>
                <p>
                  Pulsa el icono de marcador en cualquier frase del curso o de la Guía Cultural, o
                  añade tu propia nota arriba.
                </p>
              </div>
            ) : filteredPhrases.length === 0 ? (
              <div className="callout-block p-6 text-[14px] text-[#6F6E69] space-y-3">
                <p className="font-medium text-[#1A1A1A]">
                  No quedan frases pendientes de repaso.
                </p>
                <button
                  type="button"
                  onClick={() => setOnlyLearning(false)}
                  className="btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                >
                  Mostrar todas ({savedPhrases.length})
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E9E9E7] border-b border-[#E9E9E7]">
                {filteredPhrases.map((p) => (
                  <div
                    key={p.id || p.phraseKey}
                    className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded-[4px] bg-[#F1F1EF] px-1.5 py-0.5 text-[11px] font-medium text-[#5D5B54]">
                          {p.category}
                        </span>
                        <span
                          className={`rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium ${
                            p.mastery === 'mastered'
                              ? 'bg-[#EDF3EC] text-[#2B6338]'
                              : 'bg-[#FBF3DB] text-[#855E14]'
                          }`}
                        >
                          {p.mastery === 'mastered' ? 'Dominada' : 'En repaso'}
                        </span>
                      </div>
                      <p className="text-[16.5px] font-semibold text-[#1A1A1A]">
                        <PortugueseText text={p.ptPt} />
                      </p>
                      <p className="text-[14px] text-[#5D5B54]">{p.esMeaning}</p>
                      {p.pronunciationTip && (
                        <p className="font-mono text-[12px] text-[#787774]">
                          {p.pronunciationTip}
                        </p>
                      )}
                      {p.personalNote && (
                        <p className="text-[13px] italic text-[#787774]">{p.personalNote}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {p.audioId && <AudioButton audioId={p.audioId} compact />}
                      {p.id && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void updatePhraseMastery(
                                p.id!,
                                p.mastery === 'mastered' ? 'learning' : 'mastered'
                              )
                            }
                            className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{p.mastery === 'mastered' ? 'Repasar' : 'Dominada'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteSavedPhrase(p.id!)}
                            className="btn-ghost p-1.5 text-[#9B9A97] hover:text-[#9F2F2D] cursor-pointer"
                            title="Eliminar"
                            aria-label="Eliminar frase"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {dialogueAttempts.length > 0 && (
            <section className="space-y-3">
              <h2 className="doc-h2 text-[17px]">Historial de charlas</h2>
              <div className="divide-y divide-[#E9E9E7] border-y border-[#E9E9E7]">
                {dialogueAttempts.slice(0, 8).map((a) => (
                  <div
                    key={a.id || a.completedAt}
                    className="py-2.5 flex items-center justify-between gap-3 text-[13.5px]"
                  >
                    <div>
                      <span className="font-medium text-[#1A1A1A]">{a.scenarioTitle}</span>
                      <span className="text-[#9B9A97] ml-2 text-xs">
                        {a.perfectTurns}/{a.totalTurns} nativo
                      </span>
                    </div>
                    <span className="font-mono text-xs font-medium text-[#1A1A1A]">
                      {a.score}%
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </article>
  );
};
