// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { courseData } from '../data/curriculum';
import { PortugueseTutor } from './PortugueseTutor';
import { recentDialogue, readPracticeReply } from '../utils/tutor';

const user = { getIdToken: vi.fn(async () => 'session') };
const request = vi.fn();
const scene = courseData.dialogueScenarios[0];
const reply = { feedback: 'Prueba con estar a + infinitivo.', correction: 'Estou a comer.', reply: 'E quer uma bica?' };
vi.mock('../context/CourseContext', () => ({ useCourse: () => ({ user }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  request.mockReset();
});

async function compose(enabled = true) {
  vi.stubGlobal('fetch', request);
  request.mockResolvedValueOnce(Response.json({ enabled }));
  render(<PortugueseTutor scene={scene} />);
  const input = await screen.findByLabelText('Tu respuesta');
  fireEvent.change(input, { target: { value: 'Estou comendo.' } });
  return input as HTMLTextAreaElement;
}

it('submits an authenticated turn, keeps context and clears the conversation on reset', async () => {
  const input = await compose();
  request.mockResolvedValueOnce(Response.json(reply));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar al profesor' }));
  await screen.findByText(reply.feedback);
  expect(input.value).toBe('');
  expect(screen.getByText(reply.correction)).toBeTruthy();
  expect(request.mock.calls[1][1].headers.Authorization).toBe('Bearer session');
  fireEvent.change(input, { target: { value: 'Sim, obrigado.' } });
  request.mockResolvedValueOnce(Response.json({ ...reply, correction: '' }));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar al profesor' }));
  await screen.findByText('Bien dicho');
  expect(JSON.parse(request.mock.calls[2][1].body).history).toEqual([{ message: 'Estou comendo.', reply: reply.reply }]);
  fireEvent.click(screen.getByText('Reiniciar'));
  expect(screen.queryByText(reply.correction)).toBeNull();
});

it('preserves a draft when the free quota runs out and never retries automatically', async () => {
  const input = await compose();
  request.mockResolvedValueOnce(new Response(null, { status: 429 }));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar al profesor' }));
  expect((await screen.findByRole('alert')).textContent).toMatch(/límite gratuito/);
  expect(input.value).toBe('Estou comendo.');
  expect(request).toHaveBeenCalledTimes(2);
});

it('cancels a pending request on reset', async () => {
  await compose();
  request.mockImplementationOnce(() => new Promise(() => {}));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar al profesor' }));
  await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  const signal = request.mock.calls[1][1].signal;
  fireEvent.click(screen.getByText('Reiniciar'));
  expect(signal.aborted).toBe(true);
});

it('lets the learner copy and import a personal chat without sending any turns', async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  await compose(false);
  fireEvent.click(screen.getByText('Copiar ejercicio'));
  const paste = await screen.findByLabelText('Pega aquí la respuesta del profesor');
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Estou comendo.'));
  fireEvent.change(paste, { target: { value: 'Corrección: Estou a comer.\nComentario: Muy bien.\nRespuesta: <script>alert(1)</script>' } });
  fireEvent.click(screen.getByText('Añadir respuesta'));
  expect(screen.getByText('Muy bien.')).toBeTruthy();
  expect(document.querySelector('script')).toBeNull();
  expect(request).toHaveBeenCalledTimes(1);
});

it('keeps at most five exchanges and accepts a correct phrase without fabricating errors', () => {
  expect(recentDialogue(Array.from({length: 9}, (_, i) => ({ ...reply, message: String(i) }))).map(t => t.message))
    .toEqual(['4', '5', '6', '7', '8']);
  expect(readPracticeReply('**Corrección:** —\nComentario: Bien.\nRespuesta: Olá!')?.correction).toBe('');
  expect(readPracticeReply('No hay respuesta')).toBeNull();
});
