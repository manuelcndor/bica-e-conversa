import { useEffect, useRef, useState } from 'react';
import { Copy, ExternalLink, RotateCcw, Send } from 'lucide-react';
import { useCourse } from '../context/CourseContext';
import { stopCurrentAudio } from '../utils/audioEngine';
import type { DialogueScenario } from '../data/types';
import { practicePrompt, readPracticeReply, requestTutor, TutorError, type TutorReply, type TutorTurn } from '../utils/tutor';
import { AudioButton } from './AudioButton';
import { PortugueseText } from './PortugueseText';

export function PortugueseTutor({ scene }: { scene: DialogueScenario }) {
  const { user, signIn, authBusy } = useCourse();
  const first = scene.turns[0];
  const [available, setAvailable] = useState<boolean | null>(null);
  const [turns, setTurns] = useState<TutorTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [manual, setManual] = useState(false);
  const [copied, setCopied] = useState<'' | 'ready' | 'select'>('');
  const [pasted, setPasted] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const lastTurn = useRef<HTMLDivElement>(null);
  const copyVersion = useRef(0);
  const input = useRef<HTMLTextAreaElement>(null);
  const message = draft.trim();
  const direct = available && !manual;

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/tutor', { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]), cache: 'no-store' })
      .then(res => res.ok ? res.json() : null)
      .then(data => { if (!controller.signal.aborted) setAvailable(data?.enabled === true); })
      .catch(() => { if (!controller.signal.aborted) setAvailable(false); });
    return () => {
      controller.abort();
      pending.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (turns.length) lastTurn.current?.scrollIntoView?.({ block: 'start' });
  }, [turns]);

  function reset() {
    stopCurrentAudio();
    pending.current?.abort();
    pending.current = null;
    copyVersion.current++;
    setTurns([]);
    setDraft('');
    setError('');
    setBusy(false);
    setCopied('');
    setPasted('');
    input.current?.focus();
  }

  function accept(result: TutorReply) {
    const correction = result.correction.normalize() === message.normalize() ? '' : result.correction;
    setTurns(previous => [...previous, { message, ...result, correction }]);
    setDraft('');
    setCopied('');
    setPasted('');
    setError('');
  }

  async function send() {
    if (!message || !user || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setError('');
    setBusy(true);
    try {
      const token = await user.getIdToken();
      if (controller.signal.aborted) return;
      const result = await requestTutor(scene.id, turns, message, token, controller.signal);
      if (!controller.signal.aborted) accept(result);
    } catch (cause) {
      if (controller.signal.aborted) return;
      const fallback = 'No se pudo conectar. Conservamos tu respuesta para que puedas reintentarlo.';
      setError(cause instanceof TutorError ? cause.message : fallback);
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  async function copyPractice() {
    const version = ++copyVersion.current;
    const text = practicePrompt(scene, turns, message);
    setError('');
    try {
      await navigator.clipboard.writeText(text);
      if (version === copyVersion.current) setCopied('ready');
    } catch {
      if (version === copyVersion.current) setCopied('select');
    }
  }

  return (
    <section
      aria-label="Conversación con el profesor"
      className="lisboa-card p-5 sm:p-7 space-y-6 [overflow-wrap:anywhere]"
    >
      {/* Opening Turn Card */}
      <div className="space-y-4">
        <div className="flex justify-between items-center gap-2 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#13468F] text-[#F6C13B] text-xs font-bold shadow-xs">
              {first.speakerVoice === 'duarte' ? 'DS' : 'DT'}
            </span>
            <div>
              <p className="editorial-kicker text-azul">Práctica escrita libre</p>
              <h2 className="doc-h2 text-[23px] sm:text-[25px]">Practica con {first.speakerName}</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={reset}
            disabled={!turns.length && !draft}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer disabled:opacity-45"
          >
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>

        <div className="rounded-[13px] border border-[#E4D8BF] bg-[#FAF5EB] p-4 sm:p-5 space-y-3">
          <p lang="pt-PT" className="phrase">
            <PortugueseText text={first.linePt} />
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <AudioButton audioId={first.audioId} compact />
            <details className="text-sm text-[#5F5A4F]">
              <summary className="cursor-pointer font-medium hover:text-azul">Traducción</summary>
              <p className="mt-1.5 text-[#2B3140]">{first.lineEs}</p>
            </details>
          </div>
        </div>
      </div>

      {/* Conversation History */}
      <div role="log" aria-label="Turnos de conversación" aria-live="polite" className="empty:hidden space-y-5">
        {turns.map((turn, index) => (
          <div
            key={index}
            ref={index === turns.length - 1 ? lastTurn : null}
            className="scroll-mt-20 space-y-3.5 pt-5 border-t border-[#EFE6D4]"
          >
            {/* Learner Bubble */}
            <div className="rounded-[12px] bg-[#FEF4D4]/75 border border-[#EED184] px-4 py-3 text-[15.5px] text-[#16233B]">
              <strong className="text-[#855307]">Tú</strong> · <span lang="pt-PT">{turn.message}</span>
            </div>

            {/* Editorial Correction Card */}
            <div
              className={`rounded-[12px] border p-4 space-y-1.5 ${
                turn.correction
                  ? 'bg-[#FCECE4]/65 border-[#F0C8B8] border-l-4 border-l-[#C4532D]'
                  : 'bg-[#E7F2EA]/75 border-[#BBDCC4] border-l-4 border-l-[#26613E]'
              }`}
            >
              <p
                className={`text-xs font-bold uppercase tracking-wider ${
                  turn.correction ? 'text-[#A4381C]' : 'text-[#26613E]'
                }`}
              >
                {turn.correction ? 'En portugués de Portugal' : 'Bien dicho'}
              </p>
              {turn.correction && (
                <p lang="pt-PT" className="phrase phrase-compact">
                  <PortugueseText text={turn.correction} />
                </p>
              )}
              <p className="text-[15px] text-[#2B3140]">{turn.feedback}</p>
            </div>

            {/* Interlocutor Reply */}
            <div className="rounded-[12px] bg-[#E8F0FA]/60 border border-[#C6DAF3] px-4 py-3.5">
              <p className="text-xs font-semibold text-azul mb-1">{first.speakerName}</p>
              <p lang="pt-PT" className="phrase">
                <PortugueseText text={turn.reply} />
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Composer */}
      {available === null ? (
        <p role="status" className="text-sm text-[#5F5A4F]">
          Preparando la conversación…
        </p>
      ) : (
        <form
          className="space-y-3.5 border-t border-[#EFE6D4] pt-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!message || busy) return;
            if (direct) void send();
            else if (!copied) void copyPractice();
            else {
              const result = readPracticeReply(pasted);
              if (result) accept(result);
              else setError('Pega la respuesta completa con las líneas Corrección, Comentario y Respuesta.');
            }
          }}
        >
          <div className="flex items-center justify-between">
            <label htmlFor="tutor-message" className="font-semibold text-[#16233B]">
              Tu respuesta
            </label>
            <span className="text-xs tabular-nums font-medium text-[#8A8172]">{draft.length}/400</span>
          </div>

          <textarea
            ref={input}
            id="tutor-message"
            rows={3}
            lang="pt-PT"
            maxLength={400}
            readOnly={busy}
            disabled={Boolean(direct && !user)}
            placeholder={direct && !user ? 'Entra para escribir tu respuesta' : 'Escreva em português…'}
            value={draft}
            aria-describedby="practice-notice"
            className="w-full block rounded-[11px] border border-[#D4C6AB] bg-[#FAF5EB]/70 px-3.5 py-2.5 text-[15.5px] text-[#16233B] placeholder:text-[#8A8172] focus:bg-[#FFFDF8] focus:border-[#13468F] focus:outline-none resize-y transition"
            onChange={(event) => {
              copyVersion.current++;
              setDraft(event.target.value);
              setCopied('');
              setPasted('');
              setError('');
            }}
          />

          <p id="practice-notice" className="text-[13px] text-[#6B6457] leading-relaxed">
            {direct
              ? 'Google recibe tu respuesta y hasta cinco turnos previos. Puede revisarlos para mejorar sus modelos.'
              : 'La conexión directa está desactivada. Copia el ejercicio, pégalo en tu chat personal y trae la respuesta aquí.'}{' '}
            Evita datos personales. Al salir del profesor se borra esta conversación de la app.
          </p>

          {direct && !turns.length && (
            <p className="text-[13px] text-[#6B6457]">
              Si viajas al Espacio Económico Europeo, Suiza o Reino Unido, elige el chat personal.
            </p>
          )}

          <span role="status" className="sr-only">
            {busy ? 'Leyendo tu respuesta…' : ''}
          </span>
          {error && (
            <p
              role="alert"
              className="rounded-[9px] bg-[#FCECE4] border border-[#F0C6B4] px-3.5 py-2 text-sm text-[#A4381C]"
            >
              {error}
            </p>
          )}

          {direct ? (
            user ? (
              <button
                type="submit"
                className="btn-primary inline-flex items-center gap-2 py-2.5 px-5 cursor-pointer disabled:opacity-50"
                disabled={!message || busy}
              >
                <Send size={15} aria-hidden="true" className="text-[#F6C13B]" />{' '}
                <span>{busy ? 'Leyendo tu respuesta…' : 'Enviar al profesor'}</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary px-5 py-2.5 cursor-pointer"
                disabled={authBusy}
                onClick={() => void signIn()}
              >
                Entrar para practicar
              </button>
            )
          ) : !copied ? (
            <button
              type="submit"
              disabled={!message}
              className="btn-primary inline-flex items-center gap-2 py-2.5 px-5 cursor-pointer disabled:opacity-50"
            >
              <Copy size={15} className="text-[#F6C13B]" /> Copiar ejercicio
            </button>
          ) : (
            <div className="rounded-[12px] bg-[#FAF5EB] border border-[#E4D8BF] p-4 space-y-3">
              {copied === 'select' ? (
                <label className="block text-sm font-medium text-[#16233B]">
                  Selecciona y copia este ejercicio
                  <textarea
                    readOnly
                    rows={4}
                    onFocus={(e) => e.target.select()}
                    className="mt-1.5 block w-full border border-[#D4C6AB] bg-[#FFFDF8] rounded-[9px] p-2.5 text-sm"
                    value={practicePrompt(scene, turns, message)}
                  />
                </label>
              ) : (
                <p role="status" className="text-sm font-semibold text-[#26613E]">
                  Ejercicio copiado. Pégalo en tu chat.
                </p>
              )}
              <a
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-azul hover:underline"
                href="https://gemini.google.com/app"
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir chat personal <ExternalLink size={14} />
              </a>
              <label className="block text-sm font-semibold text-[#16233B]">
                Pega aquí la respuesta del profesor
                <textarea
                  value={pasted}
                  onChange={(e) => setPasted(e.target.value)}
                  maxLength={2400}
                  className="mt-1.5 block w-full border border-[#D4C6AB] bg-[#FFFDF8] p-3 rounded-[9px] font-normal text-sm focus:border-[#13468F] focus:outline-none"
                  rows={4}
                />
              </label>
              <button
                className="btn-primary px-4 py-2 cursor-pointer disabled:opacity-50"
                type="submit"
                disabled={!pasted.trim()}
              >
                Añadir respuesta
              </button>
            </div>
          )}

          {available && !busy && (
            <button
              type="button"
              className="block text-sm font-medium underline text-[#5F5A4F] hover:text-azul cursor-pointer"
              onClick={() => {
                copyVersion.current++;
                setManual(!manual);
                setCopied('');
                setPasted('');
                setError('');
              }}
            >
              {manual ? 'Volver a la conexión directa' : 'Practicar con mi chat personal'}
            </button>
          )}
        </form>
      )}
    </section>
  );
}
