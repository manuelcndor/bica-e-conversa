// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { lookupPortugueseWord, parsePortugueseSectionHtml } from '../utils/wiktionaryApi';
import { WiktionaryDrawer } from './WiktionaryDrawer';

vi.mock('../context/CourseContext', () => ({ useCourse: () => ({ savedPhrases: [] }) }));
vi.mock('../utils/wiktionaryApi', async importOriginal => ({
  ...await importOriginal<typeof import('../utils/wiktionaryApi')>(),
  lookupPortugueseWord: vi.fn(),
}));

it('jumps from an inflection to its lemma and restores distinct recent words after reopening', async () => {
  HTMLElement.prototype.scrollTo = vi.fn();
  vi.mocked(lookupPortugueseWord).mockImplementation(async word => {
    const definition = word === 'vê-los'
      ? '<span class="form-of-definition">form of <a href="/wiki/ver#Portuguese">ver</a></span>'
      : 'to see';
    return {
      status: 'found', requestedWord: word, cleanedWord: word, triedCandidates: [word],
      entry: parsePortugueseSectionHtml('<h3>Verb</h3><ol><li>' + definition + '</li></ol>',
        word, word === 'vê-los' ? 'vê' : word),
    };
  });
  const view = render(<WiktionaryDrawer isOpen word="vê-los" onClose={vi.fn()} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Ir al lema «ver»' }));
  await screen.findByRole('heading', { name: 'ver' });
  fireEvent.click(screen.getByText('Volver'));
  await screen.findByRole('heading', { name: 'vê' });
  view.unmount();
  render(<WiktionaryDrawer isOpen word={null} onClose={vi.fn()} />);
  const recent = screen.getByText('Consultas recientes').parentElement!;
  expect(within(recent).getAllByRole('button').map(b => b.textContent)).toEqual(['vê-los', 'ver']);
});
