import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  Eye,
  EyeOff,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { courseData } from '../data/curriculum';
import { useCourse } from '../context/CourseContext';
import type { DialogueChoice, DialogueScenario } from '../data/types';
import { AudioButton } from './AudioButton';
import { PortugueseTutor } from './PortugueseTutor';
import { PortugueseText } from './PortugueseText';
import { playNativeAudio, stopCurrentAudio } from '../utils/audioEngine';

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export function DialogueSimulatorView({ startWithTutor = false }: { startWithTutor?: boolean }) {
  const {
    user,
    dialogueAttempts,
    recordDialogueAttempt,
    playingAudioId,
    savedPhrases,
    toggleSavePhrase,
  } = useCourse();
  const [tutorScene, setTutorScene] = useState<DialogueScenario | null>(
    startWithTutor ? courseData.dialogueScenarios[0] : null
  );
  const tutor = tutorScene !== null;
  const [activeScenario, setActiveScenario] = useState<DialogueScenario>(
    courseData.dialogueScenarios[0]
  );

  useEffect(() => {
    if (startWithTutor) {
      setTutorScene((prev) => prev ?? activeScenario);
    }
  }, [startWithTutor, activeScenario]);

  const [turnIndex, setTurnIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<DialogueChoice | null>(null);
  const [history, setHistory] = useState<
    { turnId: string; quality: DialogueChoice['quality'] }[]
  >([]);
  const [showTranslation, setShowTranslation] = useState(true);
  const [finished, setFinished] = useState(false);
  const [savingResult, setSavingResult] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);

  const savedKeys = new Set(savedPhrases.map((p) => p.phraseKey));

  const resetScenario = useCallback((scenario: DialogueScenario) => {
    stopCurrentAudio();
    setActiveScenario(scenario);
    setTurnIndex(0);
    setSelectedChoice(null);
    setHistory([]);
    setFinished(false);
    setSavedOnce(false);
  }, []);

  const currentTurn = activeScenario.turns[turnIndex];

  const handleChoose = useCallback(
    (choice: DialogueChoice) => {
      if (selectedChoice) return;
      setSelectedChoice(choice);
      setHistory((prev) => [...prev, { turnId: currentTurn.id, quality: choice.quality }]);
      void playNativeAudio(choice.audioId);
    },
    [currentTurn.id, selectedChoice]
  );

  const handleNext = useCallback(() => {
    stopCurrentAudio();
    if (turnIndex + 1 < activeScenario.turns.length) {
      setTurnIndex((i) => i + 1);
      setSelectedChoice(null);
    } else {
      setFinished(true);
    }
  }, [activeScenario.turns.length, turnIndex]);

  useEffect(() => {
    if (finished || tutor) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        (e.key === 'Enter' && e.target instanceof HTMLButtonElement) ||
        isEditableElement(e.target) ||
        document.querySelector('[role="dialog"]')
      )
        return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        if (playingAudioId === currentTurn.audioId) {
          stopCurrentAudio();
        } else {
          void playNativeAudio(currentTurn.audioId);
        }
      } else if (!selectedChoice && ['1', '2', '3'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const ch = currentTurn.choices[idx];
        if (ch) {
          e.preventDefault();
          handleChoose(ch);
        }
      } else if (selectedChoice && (e.key === 'Enter' || e.key === 'ArrowRight')) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentTurn, tutor, finished, handleChoose, handleNext, playingAudioId, selectedChoice]);

  const perfectTurns = history.filter((h) => h.quality === 'native').length;
  const okTurns = history.filter((h) => h.quality === 'ok').length;
  const totalTurns = activeScenario.turns.length;
  const computedScore = Math.round(
    (perfectTurns * 100 + okTurns * 65) / Math.max(1, totalTurns)
  );

  const currentScenarioIdx = courseData.dialogueScenarios.findIndex(
    (s) => s.id === activeScenario.id
  );
  const nextScenario =
    courseData.dialogueScenarios[
      (currentScenarioIdx + 1) % courseData.dialogueScenarios.length
    ];

  const handleSaveAttempt = async () => {
    setSavingResult(true);
    try {
      const ok = await recordDialogueAttempt({
        scenarioId: activeScenario.id,
        scenarioTitle: activeScenario.title,
        score: computedScore,
        perfectTurns,
        totalTurns,
      });
      if (ok) setSavedOnce(true);
    } finally {
      setSavingResult(false);
    }
  };

  const bestScoreFor = (scenarioId: string) => {
    const matches = dialogueAttempts.filter((a) => a.scenarioId === scenarioId);
    if (!matches.length) return null;
    return Math.max(...matches.map((m) => m.score));
  };

  const turnSavedKey = `dlg_${currentTurn.id}`;
  const isTurnSaved = savedKeys.has(turnSavedKey);

  return (
    <article className="space-y-7 pb-20">
      <header className="lisboa-card overflow-hidden">
        <div className="azulejo-frieze" aria-hidden="true" />
        <div className="p-5 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <p className="editorial-kicker">Conversación real · Lisboa, Tondela y Aveiro</p>
            <h1 className="doc-h1">Simulador de charlas</h1>
            <p className="text-[16.5px] text-[#5F5A4F] leading-relaxed">
              {tutor
                ? 'Responde con tus propias palabras. Recibirás una corrección en español y otra pregunta en portugués de Portugal.'
                : 'Escucha a Don Silvino y a su amiga de Tondela y elige la respuesta más natural en Portugal.'}
            </p>
          </div>

          <div
            className="inline-flex flex-wrap gap-1 rounded-[11px] bg-[#F3ECDD] p-1 border border-[#E5DAC2]"
            role="group"
            aria-label="Modo de conversación"
          >
            {['Charlas guiadas', 'Profesor de portugués'].map((name, index) => (
              <button
                key={name}
                type="button"
                aria-pressed={tutor === (index === 1)}
                onClick={() => {
                  stopCurrentAudio();
                  setTutorScene(index === 1 ? tutorScene ?? activeScenario : null);
                }}
                className="cursor-pointer rounded-[8px] px-3.5 py-2 text-[14px] font-semibold text-[#5F5A4F] transition hover:text-[#16233B] aria-pressed:bg-[#13468F] aria-pressed:text-[#FFFDF8] aria-pressed:shadow-xs"
              >
                {name}
              </button>
            ))}
          </div>

          {tutor ? (
            <label className="block text-sm font-semibold text-[#16233B]">
              Escena
              <select
                className="block mt-1.5 w-full rounded-[10px] border border-[#D4C6AB] bg-[#FAF5EB]/70 px-3.5 py-2.5 text-base font-normal text-[#16233B] focus:bg-[#FFFDF8] focus:border-[#13468F] focus:outline-none"
                value={tutorScene.id}
                onChange={(event) => {
                  stopCurrentAudio();
                  setTutorScene(
                    courseData.dialogueScenarios.find((sc) => sc.id === event.target.value) ??
                      activeScenario
                  );
                }}
              >
                {courseData.dialogueScenarios.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.title}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {courseData.dialogueScenarios.map((sc, idx) => {
                const isSelected = sc.id === activeScenario.id;
                const best = bestScoreFor(sc.id);
                return (
                  <button
                    key={sc.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => resetScenario(sc)}
                    className={`text-left rounded-[12px] border p-3.5 transition cursor-pointer ${
                      isSelected
                        ? 'border-[#13468F] bg-[#E8F0FA]/70 shadow-xs'
                        : 'border-[#E6DCC6] bg-[#FAF5EB]/55 hover:bg-[#FFFDF8] hover:border-[#C9B796]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold">
                      <span className="tabular-nums text-[#C4532D]">
                        0{idx + 1} · {sc.difficulty}
                      </span>
                      {best !== null && (
                        <span className="tabular-nums rounded-full bg-[#E7F2EA] px-2 py-0.5 text-[#26613E]">
                          Mejor: {best}%
                        </span>
                      )}
                    </div>
                    <p className="doc-h2 text-[18.5px] mt-1">{sc.title}</p>
                    <p className="text-xs text-[#6B6457] mt-0.5">{sc.regionTag}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {tutor ? (
        <PortugueseTutor key={JSON.stringify([tutorScene.id, user?.uid])} scene={tutorScene} />
      ) : (
        <section className="lisboa-card p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="doc-h2 text-[23px]">{activeScenario.title}</h2>
              <p className="text-[14px] text-[#5F5A4F]">
                {activeScenario.setting} — {activeScenario.summary}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                aria-pressed={!showTranslation}
                className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs cursor-pointer"
              >
                {showTranslation ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{showTranslation ? 'Ocultar español' : 'Mostrar español'}</span>
              </button>
              <button
                type="button"
                onClick={() => resetScenario(activeScenario)}
                className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reiniciar</span>
              </button>
            </div>
          </div>

          {!finished ? (
            <div className="space-y-6">
              {/* Warm Progress Track */}
              <div className="flex items-center gap-2">
                {activeScenario.turns.map((t, idx) => (
                  <div
                    key={t.id}
                    className={`h-1.5 flex-1 rounded-full transition ${
                      idx < turnIndex
                        ? 'bg-[#26613E]'
                        : idx === turnIndex
                        ? 'bg-[#13468F]'
                        : 'bg-[#E7DECB]'
                    }`}
                  />
                ))}
                <span className="tabular-nums text-xs font-semibold text-[#5F5A4F] ml-1">
                  {turnIndex + 1}/{totalTurns}
                </span>
              </div>

              {/* Lisbon Café Speaker Block */}
              <div className="rounded-[14px] border border-[#E4D8BF] bg-[#FAF5EB] p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#13468F] text-[#F6C13B] tabular-nums text-xs font-bold shadow-xs">
                      {currentTurn.speakerVoice === 'duarte' ? 'DS' : 'DT'}
                    </span>
                    <div className="text-[13.5px]">
                      <span className="font-bold text-[#16233B]">
                        {currentTurn.speakerName}
                      </span>
                      <span className="text-[#8A8172]"> · {currentTurn.speakerRole}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <AudioButton audioId={currentTurn.audioId} label="Escuchar" compact />
                    <button
                      type="button"
                      onClick={() =>
                        void toggleSavePhrase({
                          phraseKey: turnSavedKey,
                          ptPt: currentTurn.linePt,
                          esMeaning: currentTurn.lineEs,
                          pronunciationTip: currentTurn.ipaHint,
                          category: activeScenario.title.slice(0, 60),
                          audioId: currentTurn.audioId,
                        })
                      }
                      aria-pressed={isTurnSaved}
                      className={`inline-flex items-center justify-center rounded-[9px] border p-1.5 transition cursor-pointer ${
                        isTurnSaved
                          ? 'bg-[#FEF4D4] border-[#E5A317] text-[#855307]'
                          : 'bg-[#FFFDF8] border-[#D4C6AB] text-[#8A8172] hover:bg-[#EFE6D4] hover:text-[#16233B]'
                      }`}
                      title={isTurnSaved ? 'Guardada en Mi cuaderno' : 'Guardar frase en Mi cuaderno'}
                      aria-label="Guardar intervención en Mi cuaderno"
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${isTurnSaved ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                <p className="phrase">
                  “<PortugueseText text={currentTurn.linePt} />”
                </p>

                {showTranslation && (
                  <div className="space-y-0.5 text-[14px]">
                    <p className="text-[#4F4B42]">{currentTurn.lineEs}</p>
                    <p className="text-azul font-semibold">{currentTurn.ipaHint}</p>
                  </div>
                )}

                {currentTurn.contextNote && (
                  <p className="text-[13px] text-[#5F5A4F] border-t border-[#E4D8BF] pt-2.5">
                    <strong className="font-semibold text-[#C4532D]">Nota: </strong>
                    {currentTurn.contextNote}
                  </p>
                )}
              </div>

              {/* Reply Options */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="editorial-kicker text-azul">Tu respuesta</p>
                  <span className="hidden sm:inline-flex items-center gap-1.5 text-[11.5px] text-[#8A8172]">
                    <kbd className="kbd-hint">R</kbd> repetir
                    <kbd className="kbd-hint ml-1">1-3</kbd> elegir
                  </span>
                </div>

                {currentTurn.choices.map((ch, cIdx) => {
                  const isSelected = selectedChoice?.id === ch.id;
                  const revealed = selectedChoice !== null;
                  const isPlayingChoice = playingAudioId === ch.audioId;

                  let rowClass = 'border-[#E6DCC6] bg-[#FFFDF8] hover:border-[#9BB9E3]';
                  if (revealed) {
                    if (ch.quality === 'native') {
                      rowClass = 'border-[#9ACBA8] bg-[#E7F2EA]/80';
                    } else if (isSelected && ch.quality === 'trap') {
                      rowClass = 'border-[#E7AE9C] bg-[#FCECE4]/90';
                    } else if (isSelected && ch.quality === 'ok') {
                      rowClass = 'border-[#EED184] bg-[#FEF4D4]/80';
                    } else {
                      rowClass = 'border-[#EFE6D4] bg-[#FFFDF8] opacity-55';
                    }
                  }

                  return (
                    <div
                      key={ch.id}
                      className={`rounded-[12px] border p-4 transition ${rowClass}`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="phrase phrase-compact">
                            <span className="tabular-nums inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F3ECDD] text-[11px] font-bold text-azul mr-2 align-middle">
                              {cIdx + 1}
                            </span>
                            <PortugueseText text={ch.ptPt} />
                          </p>
                          {showTranslation && (
                            <p className="text-[13.5px] text-[#5F5A4F] pl-7">{ch.esGloss}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 self-start">
                          <button
                            type="button"
                            aria-pressed={isPlayingChoice}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isPlayingChoice) {
                                stopCurrentAudio();
                              } else {
                                void playNativeAudio(ch.audioId);
                              }
                            }}
                            className={`inline-flex items-center gap-1 rounded-[9px] border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                              isPlayingChoice
                                ? 'bg-[#C4532D] border-[#C4532D] text-white'
                                : 'btn-secondary'
                            }`}
                            title="Escuchar pronunciación de esta opción"
                          >
                            {isPlayingChoice ? (
                              <Square className="h-3 w-3 fill-current" />
                            ) : (
                              <Play className="h-3 w-3 fill-current" />
                            )}
                            <span>{isPlayingChoice ? 'Parar' : 'Oír'}</span>
                          </button>

                          {!revealed && (
                            <button
                              type="button"
                              onClick={() => handleChoose(ch)}
                              className="btn-primary px-3 py-1 text-xs cursor-pointer"
                            >
                              Elegir
                            </button>
                          )}
                        </div>
                      </div>

                      {revealed && (isSelected || ch.quality === 'native') && (
                        <div className="mt-3 pt-2.5 border-t border-black/10 space-y-1 text-[13.5px]">
                          <p className="font-bold text-[#16233B]">
                            {ch.quality === 'native'
                              ? 'Nivel nativo PT-PT'
                              : ch.quality === 'ok'
                              ? 'Correcto'
                              : 'Trampa PT-BR o falso amigo'}
                          </p>
                          <p className="text-[#2B3140]">{ch.feedback}</p>
                          {isSelected && (
                            <p className="italic text-[#5F5A4F]">{ch.reactionLine}</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {selectedChoice && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[14px] cursor-pointer"
                  >
                    <span>
                      {turnIndex + 1 < totalTurns ? 'Siguiente turno' : 'Ver resumen'}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#F6C13B]" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-[14px] border border-[#BFD3EE] bg-gradient-to-br from-[#E8F0FA] to-[#FEF4D4]/65 p-6 space-y-4">
              <div className="space-y-1">
                <p className="editorial-kicker text-azul">Resultado de la charla</p>
                <h3 className="doc-h2 text-[30px]">{computedScore}%</h3>
                <p className="text-[15px] text-[#4F4B42]">
                  {perfectTurns} de {totalTurns} respuestas con naturalidad portuguesa en “
                  {activeScenario.title}”.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={savingResult || savedOnce}
                  onClick={() => void handleSaveAttempt()}
                  className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] cursor-pointer disabled:opacity-50"
                >
                  <Check className="h-4 w-4 text-[#F6C13B]" />
                  <span>
                    {savedOnce
                      ? 'Guardado en tu historial'
                      : savingResult
                      ? 'Guardando...'
                      : 'Guardar resultado'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => resetScenario(activeScenario)}
                  className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Repetir</span>
                </button>
                {nextScenario && nextScenario.id !== activeScenario.id && (
                  <button
                    type="button"
                    onClick={() => resetScenario(nextScenario)}
                    className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] cursor-pointer"
                  >
                    <span>Siguiente escenario</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </article>
  );
}
