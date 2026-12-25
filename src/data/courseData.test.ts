import { statSync } from 'node:fs';
import { expect, it } from 'vitest';
import data from './courseData.json';

it('covers days 1–60 in eight consecutive weeks', () => {
  expect(data.days.map(d => d.day)).toEqual(Array.from({ length: 60 }, (_, i) => i + 1));
  expect(data.weeks.map(w => w.week)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  for (const { week, startDay, endDay } of data.weeks) {
    expect(data.days.filter(d => d.week === week).map(d => d.day))
      .toEqual(Array.from({ length: endDay - startDay + 1 }, (_, i) => startDay + i));
  }
});

function collectAudioIds(value: unknown, ids: Set<string>) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (/audio.*id$/i.test(key)) {
      expect(child, key).toMatch(/^[\w-]+$/);
      ids.add(String(child));
    } else collectAudioIds(child, ids);
  }
}

it.each(['days', 'pronunciationPairs', 'dialogueScenarios', 'culturalGems'] as const)(
  'ships every audio track referenced by %s', section => {
    const ids = new Set<string>();
    collectAudioIds(data[section], ids);
    expect(ids.size).toBeGreaterThan(0);
    for (const id of ids) {
      const file = statSync('public/audio/' + id + '.mp3');
      expect(file.isFile(), id).toBe(true);
      expect(file.size, id).toBeGreaterThan(1024);
    }
  }
);

it('retains the complete set of 178 native recordings', () => {
  const ids = new Set<string>();
  collectAudioIds(data, ids);
  expect(ids.size).toBe(178);
});
