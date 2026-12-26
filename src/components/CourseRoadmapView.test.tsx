// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { courseData } from '../data/curriculum';
import { playNativeAudio } from '../utils/audioEngine';
import { CourseRoadmapView } from './CourseRoadmapView';

const course = vi.hoisted(() => ({
  progressByDay: {} as Record<number, { completed: boolean }>,
  savedPhrases: [],
  dialogueAttempts: [],
}));
vi.mock('../context/CourseContext', () => ({ useCourse: () => course }));
vi.mock('../utils/audioEngine', () => ({ playNativeAudio: vi.fn() }));

afterEach(() => {
  cleanup();
  course.progressByDay = {};
  vi.clearAllMocks();
});

it('keeps the cover, native clip and action on the same first pending day', () => {
  const select = vi.fn();
  const view = <CourseRoadmapView onSelectDay={select} onNavigateTab={vi.fn()} />;
  const { rerender } = render(view);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(courseData.days[0].phrases[0].ptPt);
  course.progressByDay = { 1: { completed: true }, 3: { completed: true } };
  rerender(<CourseRoadmapView onSelectDay={select} onNavigateTab={vi.fn()} />);
  const phrase = courseData.days[1].phrases[0];
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(phrase.ptPt);
  expect(screen.getByText(phrase.esMeaning)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Escuchar audio/ }));
  expect(playNativeAudio).toHaveBeenCalledWith(phrase.audioId, expect.objectContaining({ playbackRate: 1 }));
  fireEvent.click(screen.getByRole('button', { name: 'Empezar día 2' }));
  expect(select).toHaveBeenCalledWith(2);
});

it('offers review after completion and explains the empty pending filter', () => {
  course.progressByDay = Object.fromEntries(courseData.days.map(d => [d.day, { completed: true }]));
  const select = vi.fn();
  render(<CourseRoadmapView onSelectDay={select} onNavigateTab={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Repasar día 60' }));
  expect(select).toHaveBeenCalledWith(60);
  fireEvent.click(screen.getByRole('button', { name: 'Pendientes' }));
  expect(screen.getByText(/Has completado/)).toBeTruthy();
});
