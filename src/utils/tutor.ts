import type { DialogueScenario } from '../data/types';

export interface TutorReply {
  reply: string;
  correction: string;
  feedback: string;
}

export interface TutorTurn extends TutorReply {
  message: string;
}

export function recentDialogue(turns: TutorTurn[]) {
  return turns.slice(-5).map(({ message, reply }) => ({ message, reply }));
}

// Manual practice works with the learner's personal chat when server access is unavailable.
// Nothing is sent to a third party by this function.
export function practicePrompt(scene: DialogueScenario, turns: TutorTurn[], message: string) {
  const first = scene.turns[0];
  const history = recentDialogue(turns).map(t => `Yo — ${t.message}\nTú — ${t.reply}`).join('\n');
  return `Ayúdame a practicar portugués de Portugal. Soy hispanohablante y conozco el portugués de Brasil.
Interpreta a ${first.speakerName} en esta situación: ${scene.setting}.
Responde a mi última intervención y haz una pregunta breve para continuar. Mantén el trato de la escena.
Corrige mi portugués sin cambiar lo que quiero decir. Distingue errores de variantes brasileñas válidas. No inventes fallos.
Escribe solo tres líneas, sin formato, con estas etiquetas:
Corrección: mi frase corregida en portugués de Portugal, o un guion si ya es natural
Comentario: una explicación concreta en español, en una o dos frases
Respuesta: lo que me dirías en portugués de Portugal, con tu pregunta

Tú — ${first.linePt}
${history ? history + '\n' : ''}Yo — ${message}`;
}

export function readPracticeReply(text: string): TutorReply | null {
  const lines = text.replace(/\*\*/g, '').trim();
  const match = /^Correcci[oó]n:\s*(.*?)\s*Comentario:\s*(.*?)\s*Respuesta:\s*(.+)$/is.exec(lines);
  if (!match || !match.slice(1).every(s => s.trim() && s.length <= 600)) return null;
  return {
    correction: /^[-–—]$/.test(match[1].trim()) ? '' : match[1].trim(),
    feedback: match[2].trim(),
    reply: match[3].trim(),
  };
}

export class TutorError extends Error {}

export async function requestTutor(
  scene: string, turns: TutorTurn[], message: string, token: string, signal: AbortSignal,
): Promise<TutorReply> {
  const response = await fetch('/api/tutor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ scene, history: recentDialogue(turns), message }),
    signal,
  });
  if (response.status === 429) throw new TutorError('Has llegado al límite gratuito. Espera un poco o vuelve a intentarlo mañana.');
  if (response.status === 401 || response.status === 403) throw new TutorError('Entra con la cuenta autorizada para practicar aquí.');
  if (!response.ok) throw new TutorError('El profesor no está disponible. Tu texto sigue aquí para volver a intentarlo.');
  const data = await response.json();
  if (typeof data?.reply !== 'string' || !data.reply.trim() || typeof data.feedback !== 'string' ||
      !data.feedback.trim() || typeof data.correction !== 'string') {
    throw new TutorError('La respuesta llegó incompleta. Vuelve a intentarlo.');
  }
  return { reply: data.reply, correction: data.correction, feedback: data.feedback };
}
