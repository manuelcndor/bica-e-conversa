// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DaySearch, remainingMinutes } from './DaySearch';
import { courseData } from '../data/curriculum';

afterEach(cleanup);

it.each(['voce', 'bica', 'Aveiro', 'WhatsApp'])('finds %s in the course and jumps to a result', term => {
  const select = vi.fn();
  render(<DaySearch onSelectDay={select} />);
  const input = screen.getByRole('searchbox');
  fireEvent.change(input, { target: { value: term } });
  const result = screen.getAllByRole('button')[0];
  expect(result.textContent?.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()).toContain(term.toLowerCase());
  fireEvent.click(result);
  expect(select).toHaveBeenCalledWith(Number(result.textContent?.match(/Día (\d+)/)?.[1]));
  expect(screen.queryByRole('button')).toBeNull();
});

it('matches day numbers exactly, rejecting out-of-range queries', () => {
  const select = vi.fn();
  render(<DaySearch onSelectDay={select} />);
  const input = screen.getByRole('searchbox');
  for (const value of ['61', '0', 'Día 1', '60']) {
    fireEvent.change(input, { target: { value } });
    fireEvent.submit(screen.getByRole('search'));
  }
  expect(select.mock.calls).toEqual([[1], [60]]);
});

it('sums pending durations across the whole week regardless of other weeks', () => {
  const days = courseData.days.filter(day => day.week === 1);
  expect(remainingMinutes(1, { 1: { completed: true }, 8: { completed: true } }))
    .toBe(days.slice(1).reduce((total, d) => total + d.durationMin, 0));
  expect(remainingMinutes(1, Object.fromEntries(days.map(d => [d.day, { completed: true }])))).toBe(0);
});
