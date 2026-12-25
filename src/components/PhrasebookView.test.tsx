// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PhrasebookView } from './PhrasebookView';

const course = vi.hoisted(() => ({
  user: { uid: 'test' },
  dialogueAttempts: [],
  savedPhrases: ['bica', 'pão', 'água'].map((ptPt, i) => ({
    ptPt, id: ptPt, phraseKey: ptPt, esMeaning: ['café', 'pan', 'agua'][i],
    mastery: i === 2 ? 'mastered' : 'learning', personalNote: 'privada',
  })),
  updatePhraseMastery: vi.fn(),
}));
vi.mock('../context/CourseContext', () => ({ useCourse: () => course }));
afterEach(cleanup);

it('copies only visible phrase pairs without personal notes', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  render(<PhrasebookView />);
  fireEvent.click(screen.getByText(/Solo en repaso/));
  fireEvent.click(screen.getByText(/Copiar chuleta/));
  await screen.findByText('Chuleta copiada.');
  expect(writeText).toHaveBeenCalledWith('- bica — café\n- pão — pan');
});

it('keeps the round stable across live updates and retries only missed cards', async () => {
  course.updatePhraseMastery.mockImplementation(async (id, mastery) => {
    course.savedPhrases = course.savedPhrases.map(p => p.id === id ? { ...p, mastery } : p).reverse();
    return true;
  });
  render(<PhrasebookView />);
  fireEvent.click(screen.getByText(/Solo en repaso/));
  fireEvent.click(screen.getByText('Flashcards'));
  fireEvent.keyDown(window, { key: 'm' });
  await screen.findByText('pan');
  fireEvent.click(screen.getByText('Terminar'));
  expect(screen.getByRole('status').textContent).toBe('Dominadas: 1 · En repaso: 1');
  fireEvent.click(screen.getByText('Repasar solo las falladas'));
  expect(screen.getByText('1 / 1')).toBeTruthy();
  expect(screen.getByText('pan')).toBeTruthy();
  fireEvent.click(screen.getByText('Marcar dominada'));
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Dominadas: 1 · En repaso: 0'));
  expect(screen.queryByText('Repasar solo las falladas')).toBeNull();
});
