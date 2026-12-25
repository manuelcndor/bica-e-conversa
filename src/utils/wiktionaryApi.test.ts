// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildWiktionaryPhraseKey, cleanPortugueseWord, generateLookupCandidates,
  clearWiktionaryCache, lookupPortugueseWord, sanitizeWiktionaryHtml,
} from './wiktionaryApi';

describe('Portuguese lookup', () => {
  it.each([
    ['  «Olá!»… ', 'Olá'], ['(pão   de\t ló)', 'pão de ló'],
    ['“d’água”', 'd’água'], [' ¿…? ', ''],
  ])('cleans %s', (raw, word) => {
    expect(cleanPortugueseWord(raw)).toBe(word);
  });

  it.each([
    ['pequeno-almoço', ['pequeno-almoço']],
    ['desenrasca-se', ['desenrasca-se', 'desenrasca', 'desenrascar']],
    ['diga-me', ['diga-me', 'diga', 'dizer']],
    ['vê-los', ['vê-los', 'vê', 'ver']],
    ['Sr.', ['senhor']],
    ['Dão', ['Dão', 'dão']], ['dão', ['dão']],
    ['Porto', ['Porto', 'porto']], ['porto', ['porto']],
  ] as const)('prioritizes candidates for %s', (word, expected) => {
    const candidates = generateLookupCandidates(word);
    expect(candidates.slice(0, expected.length)).toEqual(expected);
    expect(new Set(candidates).size).toBe(candidates.length);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    clearWiktionaryCache();
  });

  it('caches homographs separately, even after a repeated lookup', async () => {
    const fetchPage = vi.fn(async (input: string) => {
      const params = new URL(input).searchParams;
      const title = params.get('page');
      const parse = params.get('prop') === 'sections'
        ? { title, sections: [{ line: 'Portuguese', level: '2', index: '1' }] }
        : { title, text: { '*': '<h3>Noun</h3><ol><li>definition</li></ol>' } };
      return Response.json({ parse });
    });
    vi.stubGlobal('fetch', fetchPage);
    for (const word of ['dão', 'Dão', 'Porto', 'porto', 'Dão', 'porto']) {
      expect((await lookupPortugueseWord(word)).entry?.resolvedWord).toBe(word);
    }
    expect(fetchPage).toHaveBeenCalledTimes(8);
  });

  it('keeps case, accent, punctuation and truncated slug variants distinct', () => {
    const prefix = 'café'.repeat(30);
    const words = ['Dão', 'dão', 'Porto', 'porto', 'pão', 'pao', 'pá', 'pá!', '…', prefix, prefix + 's'];
    const keys = words.map(buildWiktionaryPhraseKey);
    expect(new Set(keys).size).toBe(words.length);
    keys.forEach((key, i) => {
      expect(key).toMatch(/^[a-zA-Z0-9_-]{1,100}$/);
      expect(buildWiktionaryPhraseKey(' ' + words[i] + ' ')).toBe(key);
    });
  });
});

describe('article sanitization', () => {
  it('strips active content, unsafe URLs, events and style while keeping definitions', () => {
    const root = document.createElement('div');
    root.innerHTML = sanitizeWiktionaryHtml(`
      <div class="mw-parser-output"><script>bad()</script><iframe></iframe>
      <form><input></form><img src="data:text/html,bad" onerror="bad()">
      <a href="javascript:bad()">unsafe</a><audio src="data:text/html,bad"></audio>
      <p style="color:red" onclick="bad()">coffee</p>
      <a href="/wiki/bica#Portuguese">bica</a><a href="https://example.org">reference</a></div>`);
    expect(root.querySelector('script,iframe,form,input,img,[onclick],[onerror],[style],[src]')).toBeNull();
    expect(root.querySelector('p')?.textContent).toBe('coffee');
    expect(root.querySelectorAll('a')).toHaveLength(2);
    expect(root.querySelector('[data-wiki-word="bica"]')?.getAttribute('href')).toBe('#wiktionary');
    expect(root.querySelector('a[target="_blank"]')?.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
