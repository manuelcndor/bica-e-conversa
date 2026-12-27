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
  const [tutorScene, setTutorScene] = useState<DialogueScenario | null>(startWithTutor ? courseData.dialogueScenarios[0] : null);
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
      if ((e.key === 'Enter' && e.target instanceof HTMLButtonElement) || isEditableElement(e.target) || document.querySelector('[role="dialog"]')) return;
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
    <article className="space-y-8 pb-16">
      <header className="space-y-4">
        <div className="space-y-2">
          <h1 className="doc-h1">Simulador de charlas</h1>
          <p className="text-[17px] text-[#6F6E69] leading-relaxed">
            {tutor
              ? 'Responde con tus propias palabras. Recibirás una corrección en español y otra pregunta en portugués de Portugal.'
              : 'Escucha a Don Silvino y a su amiga de Tondela y elige la respuesta más natural en Portugal.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-x-5 border-b border-[#E9E9E7]" role="group" aria-label="Modo de conversación">
          {['Charlas guiadas', 'Profesor de portugués'].map((name, index) => (
            <button key={name} type="button" aria-pressed={tutor === (index === 1)}
              onClick={() => { stopCurrentAudio(); setTutorScene(index === 1 ? tutorScene ?? activeScenario : null); }}
              className="cursor-pointer py-2 border-b-2 border-transparent text-[#6F6E69] aria-pressed:border-[#1A1A1A] aria-pressed:text-[#1A1A1A] aria-pressed:font-semibold">
              {name}
            </button>
          ))}
        </div>
        {tutor ? (
          <label className="block text-sm font-medium">Escena
            <select className="block mt-1 w-full rounded-[6px] border border-[#D3D1CB] px-2 py-2 text-base bg-white"
              value={tutorScene.id}
              onChange={event => {
                stopCurrentAudio();
                setTutorScene(courseData.dialogueScenarios.find(sc => sc.id === event.target.value) ?? activeScenario);
              }}>
              {courseData.dialogueScenarios.map(sc => <option key={sc.id} value={sc.id}>{sc.title}</option>)}
            </select>
          </label>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {courseData.dialogueScenarios.map((sc, idx) => {
              const isSelected = sc.id === activeScenario.id;
              const best = bestScoreFor(sc.id);
              return (
                <button
                  key={sc.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => resetScenario(sc)}
                  className={`text-left rounded-[6px] border px-3.5 py-2.5 transition cursor-pointer ${
                    isSelected
                      ? 'border-[#1A1A1A] bg-[#F7F6F3]'
                      : 'border-[#E9E9E7] bg-white hover:bg-[#FAFAFA]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#9B9A97]">
                    <span className="tabular-nums">
                      0{idx + 1} · {sc.difficulty}
                    </span>
                    {best !== null && (
                      <span className="tabular-nums text-[#2B6338] font-medium">
                        Mejor: {best}%
                      </span>
                    )}
                  </div>
                  <p className="doc-h2 text-[18px] mt-1">
                    {sc.title}
                  </p>
                  <p className="text-xs text-[#787774] mt-0.5">{sc.regionTag}</p>
                </button>
              );
            })}
          </div>
        )}
      </header>

      <hr className="border-[#E9E9E7]" />

      {tutor ? (
        <PortugueseTutor key={JSON.stringify([tutorScene.id, user?.uid])} scene={tutorScene} />
      ) : (
      <section className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="doc-h2 text-[22px]">{activeScenario.title}</h2>
            <p className="text-[13.5px] text-[#787774]">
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
            {/* Minimal Progress Line */}
            <div className="flex items-center gap-2">
              {activeScenario.turns.map((t, idx) => (
                <div
                  key={t.id}
                  className={`h-[3px] flex-1 transition ${
                    idx < turnIndex
                      ? 'bg-[#2B6338]'
                      : idx === turnIndex
                      ? 'bg-[#1A1A1A]'
                      : 'bg-[#E9E9E7]'
                  }`}
                />
              ))}
              <span className="tabular-nums text-xs text-[#9B9A97] ml-1">
                {turnIndex + 1}/{totalTurns}
              </span>
            </div>

            {/* Speaker Turn Block */}
            <div className="callout-block p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] bg-[#1A1A1A] text-white tabular-nums text-xs font-medium">
                    {currentTurn.speakerVoice === 'duarte' ? 'DS' : 'DT'}
                  </span>
                  <div className="text-[13px]">
                    <span className="font-semibold text-[#1A1A1A]">
                      {currentTurn.speakerName}
                    </span>
                    <span className="text-[#9B9A97]"> · {currentTurn.speakerRole}</span>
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
                    className={`inline-flex items-center justify-center rounded-[6px] border p-1.5 transition cursor-pointer ${
                      isTurnSaved
                        ? 'bg-[#FBF3DB] border-[#E7D39B] text-[#855E14]'
                        : 'bg-white border-[#E3E2DF] text-[#9B9A97] hover:bg-[#F7F6F3] hover:text-[#1A1A1A]'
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
                <div className="space-y-0.5 text-[13.5px]">
                  <p className="text-[#5D5B54]">{currentTurn.lineEs}</p>
                  <p className="text-[#1D5A8A] font-medium">{currentTurn.ipaHint}</p>
                </div>
              )}

              {currentTurn.contextNote && (
                <p className="text-[13px] text-[#6F6E69] border-t border-[#E5E3DF] pt-2.5">
                  Nota: {currentTurn.contextNote}
                </p>
              )}
            </div>

            {/* Reply Options */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#9B9A97]">
                  Tu respuesta
                </p>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[11.5px] text-[#9B9A97]">
                  <kbd className="kbd-hint">R</kbd> repetir
                  <kbd className="kbd-hint ml-1">1-3</kbd> elegir
                </span>
              </div>

              {currentTurn.choices.map((ch, cIdx) => {
                const isSelected = selectedChoice?.id === ch.id;
                const revealed = selectedChoice !== null;
                const isPlayingChoice = playingAudioId === ch.audioId;

                let rowClass = 'border-[#E9E9E7] bg-white';
                if (revealed) {
                  if (ch.quality === 'native') {
                    rowClass = 'border-[#BBDAC0] bg-[#EDF3EC]/70';
                  } else if (isSelected && ch.quality === 'trap') {
                    rowClass = 'border-[#EAC2C2] bg-[#FDEBEC]/80';
                  } else if (isSelected && ch.quality === 'ok') {
                    rowClass = 'border-[#E7D39B] bg-[#FBF3DB]/75';
                  } else {
                    rowClass = 'border-[#F1F1EF] bg-white opacity-55';
                  }
                }

                return (
                  <div
                    key={ch.id}
                    className={`rounded-[6px] border p-4 transition ${rowClass}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="phrase phrase-compact">
                          <span className="tabular-nums text-xs text-[#9B9A97] mr-2">
                            {cIdx + 1}.
                          </span>
                          <PortugueseText text={ch.ptPt} />
                        </p>
                        {showTranslation && (
                          <p className="text-[13px] text-[#6F6E69] pl-5">{ch.esGloss}</p>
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
                          className={`inline-flex items-center gap-1 rounded-[6px] border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                            isPlayingChoice
                              ? 'bg-[#2383E2] border-[#2383E2] text-white'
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
                            className="btn-primary px-2.5 py-1 text-xs cursor-pointer"
                          >
                            Elegir
                          </button>
                        )}
                      </div>
                    </div>

                    {revealed && (isSelected || ch.quality === 'native') && (
                      <div className="mt-3 pt-2.5 border-t border-black/8 space-y-1 text-[13px]">
                        <p className="font-semibold text-[#1A1A1A]">
                          {ch.quality === 'native'
                            ? 'Nivel nativo PT-PT'
                            : ch.quality === 'ok'
                            ? 'Correcto'
                            : 'Trampa PT-BR o falso amigo'}
                        </p>
                        <p className="text-[#37352F]">{ch.feedback}</p>
                        {isSelected && (
                          <p className="italic text-[#5D5B54]">{ch.reactionLine}</p>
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
                  className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] cursor-pointer"
                >
                  <span>
                    {turnIndex + 1 < totalTurns ? 'Siguiente turno' : 'Ver resumen'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="callout-block p-6 space-y-4">
            <div className="space-y-1">
              <p className="tabular-nums text-xs text-[#787774]">Resultado de la charla</p>
              <h3 className="doc-h2 text-[24px]">{computedScore}%</h3>
              <p className="text-[14.5px] text-[#5D5B54]">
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
                <Check className="h-4 w-4" />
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
};
