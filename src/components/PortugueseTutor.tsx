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
    <section aria-label="Conversación con el profesor" className="space-y-5 [overflow-wrap:anywhere]">
      <div className="flex justify-between items-center gap-2 flex-wrap">
        <h2 className="doc-h2 text-[26px]">Practica con {first.speakerName}</h2>
        <button type="button" onClick={reset} disabled={!turns.length && !draft}
          className="btn-ghost inline-flex items-center gap-1.5 px-2 py-2 text-sm cursor-pointer disabled:opacity-50">
          <RotateCcw size={15} /> Reiniciar
        </button>
      </div>
      <div className="space-y-2">
        <p lang="pt-PT" className="phrase"><PortugueseText text={first.linePt} /></p>
        <div className="flex flex-wrap items-center gap-4">
          <AudioButton audioId={first.audioId} compact />
          <details className="text-sm text-[#6F6E69]">
            <summary className="cursor-pointer">Traducción</summary>
            <p className="mt-1">{first.lineEs}</p>
          </details>
        </div>
      </div>

      <div role="log" aria-label="Turnos de conversación" aria-live="polite" className="empty:hidden">
        {turns.map((turn, index) => (
          <div key={index} ref={index === turns.length - 1 ? lastTurn : null}
            className="scroll-mt-20 space-y-4 py-5 border-t border-[#E9E9E7]">
            <p><strong>Tú</strong> · <span lang="pt-PT">{turn.message}</span></p>
            <div className="callout-block p-4 space-y-1">
              <p className="text-sm font-semibold">{turn.correction ? 'En portugués de Portugal' : 'Bien dicho'}</p>
              {turn.correction && (
                <p lang="pt-PT" className="phrase phrase-compact"><PortugueseText text={turn.correction} /></p>
              )}
              <p className="text-[15px]">{turn.feedback}</p>
            </div>
            <p lang="pt-PT" className="phrase"><PortugueseText text={turn.reply} /></p>
          </div>
        ))}
      </div>

      {available === null ? <p role="status">Preparando la conversación…</p> : (
        <form className="space-y-3 border-t border-[#E9E9E7] pt-4" onSubmit={event => {
          event.preventDefault();
          if (!message || busy) return;
          if (direct) void send();
          else if (!copied) void copyPractice();
          else {
            const result = readPracticeReply(pasted);
            if (result) accept(result);
            else setError('Pega la respuesta completa con las líneas Corrección, Comentario y Respuesta.');
          }
        }}>
          <div className="flex items-center justify-between">
            <label htmlFor="tutor-message" className="font-semibold">Tu respuesta</label>
            <span className="text-xs tabular-nums text-[#6F6E69]">{draft.length}/400</span>
          </div>
          <textarea ref={input} id="tutor-message" rows={3} lang="pt-PT" maxLength={400} readOnly={busy} disabled={Boolean(direct && !user)}
            placeholder={direct && !user ? "Entra para escribir tu respuesta" : "Escreva em português…"} value={draft} aria-describedby="practice-notice"
            className="w-full block rounded-[6px] border border-[#D3D1CB] px-3 py-2 resize-y"
            onChange={event => { copyVersion.current++; setDraft(event.target.value); setCopied(''); setPasted(''); setError(''); }} />
          <p id="practice-notice" className="text-sm text-[#6F6E69]">
            {direct
              ? 'Google recibe tu respuesta y hasta cinco turnos previos. Puede revisarlos para mejorar sus modelos.'
              : 'La conexión directa está desactivada. Copia el ejercicio, pégalo en tu chat personal y trae la respuesta aquí.'}
            {' '}Evita datos personales. Al salir del profesor se borra esta conversación de la app.
          </p>
          {direct && !turns.length && (
            <p className="text-sm text-[#6F6E69]">
              Si viajas al Espacio Económico Europeo, Suiza o Reino Unido, elige el chat personal.
            </p>
          )}
          <span role="status" className="sr-only">{busy ? 'Leyendo tu respuesta…' : ''}</span>
          {error && <p role="alert" className="text-sm text-[#9F2F2D]">{error}</p>}
          {direct ? (
            user ? (
              <button type="submit" className="btn-primary inline-flex items-center gap-2 py-2 px-4 cursor-pointer disabled:opacity-50"
                disabled={!message || busy}>
                <Send size={16} aria-hidden="true" /> <span>{busy ? 'Leyendo tu respuesta…' : 'Enviar al profesor'}</span>
              </button>
            ) : (
              <button type="button" className="btn-primary px-4 py-2 cursor-pointer" disabled={authBusy}
                onClick={() => void signIn()}>Entrar para practicar</button>
            )
          ) : !copied ? (
            <button type="submit" disabled={!message} className="btn-primary inline-flex items-center gap-2 py-2 px-4 cursor-pointer disabled:opacity-50">
              <Copy size={16} /> Copiar ejercicio
            </button>
          ) : (
            <div className="space-y-3">
              {copied === 'select' ? (
                <label className="block text-sm">Selecciona y copia este ejercicio
                  <textarea readOnly rows={4} onFocus={e => e.target.select()}
                    className="block w-full border rounded-[6px] p-2" value={practicePrompt(scene, turns, message)} />
                </label>
              ) : <p role="status" className="text-sm">Ejercicio copiado. Pégalo en tu chat.</p>}
              <a className="inline-flex items-center gap-1 text-[#1D5A8A] underline" href="https://gemini.google.com/app"
                target="_blank" rel="noopener noreferrer">Abrir chat personal <ExternalLink size={15} /></a>
              <label className="block">Pega aquí la respuesta del profesor
                <textarea value={pasted} onChange={e => setPasted(e.target.value)} maxLength={2400}
                  className="mt-2 block w-full border border-[#D3D1CB] p-3 rounded-[6px]" rows={4} />
              </label>
              <button className="btn-primary px-4 py-2 cursor-pointer disabled:opacity-50"
                type="submit" disabled={!pasted.trim()}>Añadir respuesta</button>
            </div>
          )}
          {available && !busy && (
            <button type="button" className="block text-sm underline text-[#6F6E69] cursor-pointer" onClick={() => {
              copyVersion.current++; setManual(!manual); setCopied(''); setPasted(''); setError('');
            }}>{manual ? 'Volver a la conexión directa' : 'Practicar con mi chat personal'}</button>
          )}
        </form>
      )}
    </section>
  );
}
