// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { PortugueseText } from './PortugueseText';

it('keeps PT-PT keywords interactive while preserving punctuation and grammatical glue', () => {
  const text = 'O pá, pois ainda cá e lá com a de dos às para convosco! PT-BR';
  const onWordClick = vi.fn();
  const view = render(<PortugueseText text={text} onWordClick={onWordClick} />);
  expect(view.container.textContent).toBe(text);
  const words = view.getAllByRole('button');
  expect(words.map(node => node.textContent)).toEqual(['pá', 'pois', 'ainda', 'cá', 'lá', 'convosco']);
  fireEvent.keyDown(words[0], { key: 'Enter' });
  expect(onWordClick).toHaveBeenCalledWith('pá');
});
