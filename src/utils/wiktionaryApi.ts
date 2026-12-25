/**
 * Client-side English Wiktionary (Portuguese section) API & parser.
 * Uses MediaWiki Action API with CORS (`origin=*`) directly from the browser.
 * Includes in-memory caching, in-flight request deduplication, Portuguese
 * enclitic/compound/capitalization resolution, PT-PT prioritized audio & IPA,
 * and strict DOM-based XSS sanitization for full article viewing.
 */

export type RegionalVariety = 'pt-pt' | 'pt-br' | 'other';

export interface WiktionaryAudio {
  id: string;
  url: string;
  fallbackUrl?: string;
  label: string;
  variety: RegionalVariety;
  durationHint?: number;
}

export interface WiktionaryIpa {
  ipa: string;
  label: string;
  variety: RegionalVariety;
}

export interface WiktionaryToken {
  text: string;
  wikiTarget?: string;
  italic?: boolean;
  bold?: boolean;
}

export interface WiktionaryExample {
  pt: string;
  translation?: string;
}

export interface WiktionaryDefinition {
  tokens: WiktionaryToken[];
  plainText: string;
  tags: string[];
  examples: WiktionaryExample[];
  lemmaLinks: string[];
  subDefinitions: WiktionaryDefinition[];
}

export interface WiktionaryPosEntry {
  partOfSpeech: string;
  partOfSpeechEs: string;
  headword?: string;
  etymologyLabel?: string;
  definitions: WiktionaryDefinition[];
  usageNotes: string[];
}

export interface WiktionaryRelatedGroup {
  group: string;
  groupEs: string;
  terms: { text: string; wikiTarget?: string }[];
}

export interface WiktionaryEntry {
  requestedWord: string;
  resolvedWord: string;
  redirectedFrom?: string;
  wikiUrl: string;
  audios: WiktionaryAudio[];
  ipas: WiktionaryIpa[];
  entries: WiktionaryPosEntry[];
  etymologies: string[];
  relatedGroups: WiktionaryRelatedGroup[];
  sanitizedFullHtml: string;
  fetchedAt: number;
}

export interface WiktionaryLookupResult {
  status: 'found' | 'not_found' | 'error';
  requestedWord: string;
  cleanedWord: string;
  triedCandidates: string[];
  entry?: WiktionaryEntry;
  errorMessage?: string;
  isRateLimited?: boolean;
}

interface MediaWikiSection {
  index: string;
  level: string;
  toclevel?: number;
  line: string;
  anchor?: string;
}

interface MediaWikiSectionsResponse {
  error?: { code?: string; info?: string };
  parse?: {
    title: string;
    sections: MediaWikiSection[];
  };
}

interface MediaWikiTextResponse {
  error?: { code?: string; info?: string };
  parse?: {
    title: string;
    text?: { '*': string };
  };
}

const WIKTIONARY_API_BASE = 'https://en.wiktionary.org/w/api.php';
const WIKTIONARY_WIKI_BASE = 'https://en.wiktionary.org/wiki/';

const entryCache = new Map<string, WiktionaryLookupResult>();
const inFlightRequests = new Map<string, Promise<WiktionaryLookupResult>>();

const ABBREVIATION_MAP: Record<string, string> = {
  sr: 'senhor',
  'sr.': 'senhor',
  sra: 'senhora',
  'sra.': 'senhora',
  dr: 'doutor',
  'dr.': 'doutor',
  dra: 'doutora',
  'dra.': 'doutora',
  'd.': 'dona',
  'n.º': 'número',
  's.f.f.': 'por favor',
  sff: 'por favor',
};

const IRREGULAR_ASSIMILATED_STEMS: Record<string, string[]> = {
  vê: ['vê', 'ver'],
  dá: ['dá', 'dar'],
  fá: ['fazer'],
  pô: ['pôr', 'por'],
  tê: ['ter'],
  trá: ['trazer'],
  di: ['dizer'],
  fi: ['fazer'],
  põe: ['pôr'],
};

const MESOCLITIC_STEM_MAP: Record<string, string> = {
  dir: 'dizer',
  far: 'fazer',
  trar: 'trazer',
};

const NON_ARTICLE_NAMESPACES = new Set([
  'appendix',
  'category',
  'citations',
  'concordance',
  'file',
  'help',
  'image',
  'index',
  'media',
  'mediawiki',
  'module',
  'portal',
  'reconstruction',
  'rhymes',
  'sign gloss',
  'special',
  'talk',
  'template',
  'thesaurus',
  'user',
  'wiktionary',
]);

const POS_SPANISH_MAP: Record<string, string> = {
  noun: 'Sustantivo',
  'proper noun': 'Nombre propio',
  verb: 'Verbo',
  adjective: 'Adjetivo',
  adverb: 'Adverbio',
  interjection: 'Interjección',
  phrase: 'Frase',
  proverb: 'Refrán',
  idiom: 'Modismo',
  expression: 'Expresión',
  pronoun: 'Pronombre',
  preposition: 'Preposición',
  conjunction: 'Conjunción',
  determiner: 'Determinante',
  article: 'Artículo',
  participle: 'Participio',
  numeral: 'Numeral',
  contraction: 'Contracción',
  particle: 'Partícula',
  prefix: 'Prefijo',
  suffix: 'Sufijo',
  abbreviation: 'Abreviatura',
  'prepositional phrase': 'Locución preposicional',
  'adverbial phrase': 'Locución adverbial',
};

const RELATED_GROUP_SPANISH_MAP: Record<string, string> = {
  'derived terms': 'Términos derivados',
  'related terms': 'Términos relacionados',
  synonyms: 'Sinónimos',
  antonyms: 'Antónimos',
  'alternative forms': 'Formas alternativas',
  'coordinate terms': 'Términos coordinados',
  hyponyms: 'Hipónimos',
  hypernyms: 'Hiperónimos',
  'see also': 'Ver también',
};

const PT_PT_REGEX =
  /\b(portugal|european|lisbon|lisboa|porto|coimbra|braga|aveiro|beira|alentejo|algarve|minho|trás-os-montes|açores|azores|madeira|northern portugal|central portugal|southern portugal|pt-pt|pt_pt|ep)\b|santamarcanda|nelson[_\s]ricardo|portuguese\s*\(portugal\)/i;

const PT_BR_REGEX =
  /\b(brazil|brasil|brazilian|são paulo|sao paulo|rio de janeiro|rio|paulista|carioca|minas gerais|bahia|recife|porto alegre|curitiba|fortaleza|nordeste|pt-br|pt_br|bp)\b|juliano|jjunho|leosls|wikiinterface/i;

const PROPER_HOMOGRAPHS = new Set([
  'Dão',
  'Porto',
  'Beira',
  'Minho',
  'Douro',
  'Tejo',
  'Aveiro',
  'Tondela',
  'Lisboa',
  'Portugal',
]);

function buildCacheKey(cleanedWord: string): string {
  const trimmed = cleanedWord.trim();
  if (PROPER_HOMOGRAPHS.has(trimmed)) {
    return trimmed;
  }
  return trimmed.toLowerCase();
}

/**
 * Cleans punctuation, quotation marks, and excess whitespace from a clicked or typed Portuguese token.
 */
export function cleanPortugueseWord(raw: string): string {
  const trimmed = raw
    .trim()
    .replace(/^[\s«»“”‘’"'¿¡?!.,;:()[\]{}—–…·•/\\<>]+/, '')
    .replace(/[\s«»“”‘’"'¿¡?!.,;:()[\]{}—–…·•/\\<>]+$/, '');
  return trimmed.replace(/\s+/g, ' ');
}

/**
 * Generates ordered Wiktionary lookup candidates for Portuguese tokens,
 * preserving exact compounds (e.g. "pequeno-almoço") first, supporting proper nouns
 * ("Lisboa", "Tondela", "Aveiro", "Dão"), abbreviations ("Sr."), enclitics ("desenrasca-se",
 * "diga-me"), assimilated clitics ("vê-los" -> "vê" / "ver"), nasal clitics, and mesoclisis.
 */
export function generateLookupCandidates(raw: string): string[] {
  const cleaned = cleanPortugueseWord(raw);
  if (!cleaned) return [];

  const candidates: string[] = [];
  const pushUnique = (value: string) => {
    const v = value.trim();
    if (v && !candidates.includes(v)) {
      candidates.push(v);
    }
  };

  const lower = cleaned.toLowerCase();

  // Check explicit abbreviations first (e.g., Sr. -> senhor)
  if (ABBREVIATION_MAP[lower]) {
    pushUnique(ABBREVIATION_MAP[lower]);
  }
  const lowerNoDot = lower.replace(/\.+$/, '');
  if (ABBREVIATION_MAP[lowerNoDot]) {
    pushUnique(ABBREVIATION_MAP[lowerNoDot]);
  }

  // Known Portuguese proper nouns that have a different lowercase homograph
  // (e.g. "Dão" wine region vs "dão" verb, "Porto" city vs "porto" harbor, "Beira" region vs "beira" edge)
  if (PROPER_HOMOGRAPHS.has(cleaned)) {
    pushUnique(cleaned);
  }

  // 1. Always try exact lowercase first (keeps compounds like "pequeno-almoço", "pica-pau"
  // and avoids sentence-initial capitalization false hits)
  pushUnique(lower);

  // 2. If the token has uppercase letters (e.g., other proper nouns like Alentejo, Caramulo),
  // try exact original capitalization and Title Case right after lowercase.
  if (cleaned !== lower) {
    pushUnique(cleaned);
    const titleCase = lower.charAt(0).toUpperCase() + lower.slice(1);
    pushUnique(titleCase);
  }

  // 3. Portuguese hyphenated enclitics & mesoclisis (tried only if exact compound failed)
  if (lower.includes('-')) {
    // Pattern D: Mesoclisis (e.g., "dir-lhe-ei", "far-se-á", "dar-te-ei")
    const mesoMatch = lower.match(
      /^([a-zà-ÿ]+r)-(?:me|te|se|nos|vos|lhe|lhes|o|a|os|as|lo|la|los|las)-(?:ei|ás|á|emos|eis|ão|ia|ias|íamos|íeis|iam)$/
    );
    if (mesoMatch) {
      const stem = mesoMatch[1];
      pushUnique(MESOCLITIC_STEM_MAP[stem] || stem);
    }

    // Pattern B: Assimilated -lo / -la / -los / -las (e.g., "vê-los", "fazê-lo", "comprá-la", "pô-lo")
    const assimilatedMatch = lower.match(/^([a-zà-ÿ]+)-(lo|la|los|las)$/);
    if (assimilatedMatch) {
      const stem = assimilatedMatch[1];
      if (IRREGULAR_ASSIMILATED_STEMS[stem]) {
        for (const form of IRREGULAR_ASSIMILATED_STEMS[stem]) {
          pushUnique(form);
        }
      } else {
        // Reconstruct dropped final -r infinitives
        if (stem.endsWith('á')) {
          pushUnique(stem.slice(0, -1) + 'ar');
        } else if (stem.endsWith('ê')) {
          pushUnique(stem.slice(0, -1) + 'er');
        } else if (stem.endsWith('ô')) {
          pushUnique(stem.slice(0, -1) + 'or');
          pushUnique(stem + 'r');
        } else if (stem.endsWith('í')) {
          pushUnique(stem.slice(0, -1) + 'ir');
        } else if (stem.endsWith('i')) {
          pushUnique(stem + 'r');
        } else if (stem.endsWith('mo')) {
          // e.g. "temo-lo" -> "temos"
          pushUnique(stem + 's');
        }
        pushUnique(stem);
      }
    }

    // Pattern A: Standard enclitics (e.g., "desenrasca-se", "diga-me", "traga-nos", "peço-vos")
    const encliticMatch = lower.match(
      /^([a-zà-ÿ]+)-(me|te|se|nos|vos|lhe|lhes|o|a|os|as|mo|ma|mos|mas|to|ta|tos|tas|lho|lha|lhos|lhas)$/
    );
    if (encliticMatch) {
      const stem = encliticMatch[1];
      const clitic = encliticMatch[2];
      // 1st-person plural drops -s before -nos ("vemo-nos" -> "vemos", "sentamo-nos" -> "sentamos")
      if (clitic === 'nos' && stem.endsWith('mo')) {
        pushUnique(stem + 's');
      }
      // Next try exact verb form ("desenrasca", "diga", "está", "sente", "traga", "desenrascar")
      pushUnique(stem);
      // Fallback infinitive guesses if inflected page doesn't exist
      if (stem === 'diga') {
        pushUnique('dizer');
      } else if (stem.endsWith('a') && stem.length >= 3) {
        pushUnique(stem + 'r');
      } else if (stem.endsWith('e') && stem.length >= 3) {
        pushUnique(stem.slice(0, -1) + 'ar');
        pushUnique(stem + 'r');
        pushUnique(stem.slice(0, -1) + 'ir');
      }
    }

    // Pattern C: Nasal -no / -na / -nos / -nas (e.g., "fazem-no", "dão-na")
    const nasalMatch = lower.match(/^([a-zà-ÿ]+)-(no|na|nos|nas)$/);
    if (nasalMatch) {
      pushUnique(nasalMatch[1]);
    }
  }

  // Cap total candidates to avoid excessive API calls
  return candidates.slice(0, 6);
}

/**
 * Generates a Firestore-safe, deterministic ASCII phraseKey for Wiktionary words.
 * Hashes exact trimmed input case-sensitively so homographs like "Dão" vs "dão"
 * and accent pairs like "pão" vs "pao" never collide.
 */
export function buildWiktionaryPhraseKey(word: string): string {
  const exact = word.trim();
  const asciiSlug = exact
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 52);

  // Small deterministic FNV-1a 32-bit hash over exact UTF-16 code units (case- & accent-sensitive)
  let hash = 2166136261;
  for (let i = 0; i < exact.length; i += 1) {
    hash ^= exact.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hashSuffix = (hash >>> 0).toString(36).slice(0, 6);
  return `wikt_${asciiSlug || 'pt'}_${hashSuffix}`;
}

async function fetchJsonSafe<T>(url: string, signal?: AbortSignal): Promise<{ data?: T; rateLimited?: boolean; networkError?: string }> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return { networkError: 'No se pudo conectar con Wiktionary. Comprueba tu conexión.' };
  }

  const text = await response.text();
  if (response.status === 429 || /too many requests/i.test(text)) {
    return {
      rateLimited: true,
      networkError: 'Wiktionary limitó temporalmente las consultas. Espera unos segundos e inténtalo de nuevo.',
    };
  }

  if (!response.ok) {
    return {
      networkError: `Wiktionary respondió con estado ${response.status}.`,
    };
  }

  try {
    const parsed = JSON.parse(text) as T;
    return { data: parsed };
  } catch {
    return {
      networkError: 'Respuesta inesperada de Wiktionary. Inténtalo de nuevo.',
    };
  }
}

async function fetchPortugueseSectionIndex(
  page: string,
  signal?: AbortSignal
): Promise<{
  found: boolean;
  resolvedTitle?: string;
  sectionIndex?: string;
  rateLimited?: boolean;
  networkError?: string;
}> {
  const url = `${WIKTIONARY_API_BASE}?action=parse&page=${encodeURIComponent(page)}&prop=sections&redirects=1&format=json&origin=*`;
  const res = await fetchJsonSafe<MediaWikiSectionsResponse>(url, signal);
  if (res.networkError || !res.data) {
    return { found: false, rateLimited: res.rateLimited, networkError: res.networkError };
  }

  if (res.data.error || !res.data.parse) {
    return { found: false };
  }

  const sections = res.data.parse.sections || [];
  // Prefer exact top-level Portuguese section (toclevel === 1 or level === "2")
  const ptSection =
    sections.find(
      (s) => s.line === 'Portuguese' && (s.toclevel === 1 || Number(s.level) === 2)
    ) || sections.find((s) => s.line === 'Portuguese');

  if (!ptSection) {
    return { found: false };
  }

  return {
    found: true,
    resolvedTitle: res.data.parse.title || page,
    sectionIndex: ptSection.index,
  };
}

async function fetchSectionHtml(
  page: string,
  sectionIndex: string,
  signal?: AbortSignal
): Promise<{ html?: string; rateLimited?: boolean; networkError?: string }> {
  const url = `${WIKTIONARY_API_BASE}?action=parse&page=${encodeURIComponent(page)}&section=${encodeURIComponent(sectionIndex)}&prop=text&redirects=1&format=json&origin=*`;
  const res = await fetchJsonSafe<MediaWikiTextResponse>(url, signal);
  if (res.networkError || !res.data) {
    return { rateLimited: res.rateLimited, networkError: res.networkError };
  }
  const html = res.data.parse?.text?.['*'];
  if (!html) {
    return { networkError: 'No se encontró contenido para la sección en portugués.' };
  }
  return { html };
}

function normalizeWikimediaUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }
  if (trimmed.startsWith('http://upload.wikimedia.org/')) {
    return trimmed.replace(/^http:\/\//, 'https://');
  }
  return trimmed;
}

function classifyVariety(text: string): RegionalVariety {
  const hasPtPt = PT_PT_REGEX.test(text);
  const hasPtBr = PT_BR_REGEX.test(text);
  if (hasPtPt && !hasPtBr) return 'pt-pt';
  if (hasPtBr && !hasPtPt) return 'pt-br';
  if (hasPtPt && hasPtBr) {
    // Pick whichever comes first in the label
    const ptIdx = text.search(PT_PT_REGEX);
    const brIdx = text.search(PT_BR_REGEX);
    return ptIdx <= brIdx ? 'pt-pt' : 'pt-br';
  }
  return 'other';
}

function varietyRank(v: RegionalVariety): number {
  if (v === 'pt-pt') return 0;
  if (v === 'other') return 1;
  return 2;
}

function formatRegionLabel(rawLabel: string, variety: RegionalVariety, fallbackTitle: string): string {
  let clean = rawLabel
    .replace(/\bAudio\b\s*:?/gi, '')
    .replace(/\(file\)/gi, '')
    .replace(/\[edit\]/gi, '')
    .replace(/\b\d+:\d+\b/g, '')
    .replace(/^\s*[:\-–—•]+\s*/, '')
    .replace(/\s*[:\-–—•]+\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip surrounding outer parentheses if they wrap the whole label
  if (clean.startsWith('(') && clean.endsWith(')')) {
    clean = clean.slice(1, -1).trim();
  }

  // Translate common English region labels cleanly to Spanish
  clean = clean
    .replace(/\bLisbon\b/gi, 'Lisboa')
    .replace(/\bBrazil\b/gi, 'Brasil')
    .replace(/\bNorthern Portugal\b/gi, 'Norte de Portugal')
    .replace(/\bSouthern Portugal\b/gi, 'Sur de Portugal')
    .replace(/\bCentral Portugal\b/gi, 'Centro de Portugal')
    .replace(/\bEuropean Portuguese\b/gi, 'Portugal')
    .replace(/\bAzores\b/gi, 'Azores');

  if (!clean || clean.length > 65) {
    if (variety === 'pt-pt') {
      return /lisbo/i.test(fallbackTitle) ? 'Portugal (Lisboa)' : 'Portugal';
    }
    if (variety === 'pt-br') {
      return /paulo/i.test(fallbackTitle) ? 'Brasil (São Paulo)' : 'Brasil';
    }
    return 'Portugués';
  }
  return clean;
}

function extractWikiLinkTarget(href: string | null): { target?: string; externalUrl?: string; isRedlink?: boolean } {
  if (!href) return {};
  const trimmed = href.trim();

  // Block dangerous schemes
  if (/^(javascript|vbscript|data):/i.test(trimmed)) {
    return {};
  }

  if (trimmed.includes('redlink=1')) {
    return { isRedlink: true };
  }

  // Match /wiki/<Title>#<Fragment>
  if (trimmed.startsWith('/wiki/')) {
    const withoutPrefix = trimmed.slice('/wiki/'.length);
    const [rawPath] = withoutPrefix.split('#');
    let decoded: string;
    try {
      decoded = decodeURIComponent(rawPath).replace(/_/g, ' ').trim();
    } catch {
      decoded = rawPath.replace(/_/g, ' ').trim();
    }

    if (!decoded) return {};

    // Check namespace prefix (e.g., Appendix:, Category:, File:, Wiktionary:)
    const colonIdx = decoded.indexOf(':');
    if (colonIdx > 0) {
      const ns = decoded.slice(0, colonIdx).toLowerCase();
      if (NON_ARTICLE_NAMESPACES.has(ns)) {
        return { externalUrl: `${WIKTIONARY_WIKI_BASE}${withoutPrefix}` };
      }
    }
    return { target: decoded };
  }

  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return { externalUrl: trimmed };
  }
  if (trimmed.startsWith('//')) {
    return { externalUrl: `https:${trimmed}` };
  }

  return {};
}

function getHeadingInfo(el: Element): { level: number; text: string } | null {
  let headingEl: Element | null = null;
  if (/^H[2-6]$/.test(el.tagName)) {
    headingEl = el;
  } else if (el.classList.contains('mw-heading')) {
    headingEl = el.querySelector('h2, h3, h4, h5, h6');
  }
  if (!headingEl) return null;

  const level = Number(headingEl.tagName.slice(1));
  const clone = headingEl.cloneNode(true) as Element;
  clone.querySelectorAll('.mw-editsection').forEach((n) => n.remove());
  const text = (clone.textContent || '').replace(/\s+/g, ' ').trim();
  return { level, text };
}

function extractAudiosFromDoc(root: Element): WiktionaryAudio[] {
  const audios: WiktionaryAudio[] = [];
  const seenUrls = new Set<string>();

  const audioElements = Array.from(root.querySelectorAll('audio'));
  audioElements.forEach((audioEl, idx) => {
    const sources: { url: string; isMp3: boolean; isOgg: boolean }[] = [];

    const directSrc = audioEl.getAttribute('src');
    if (directSrc) {
      const normalized = normalizeWikimediaUrl(directSrc);
      if (normalized.startsWith('https://')) {
        sources.push({
          url: normalized,
          isMp3: /\.mp3(\?|$)/i.test(normalized),
          isOgg: /\.ogg(\?|$)/i.test(normalized),
        });
      }
    }

    audioEl.querySelectorAll('source').forEach((sourceEl) => {
      const src = sourceEl.getAttribute('src');
      if (!src) return;
      const normalized = normalizeWikimediaUrl(src);
      if (!normalized.startsWith('https://')) return;
      const type = (sourceEl.getAttribute('type') || '').toLowerCase();
      const transcodeKey = (sourceEl.getAttribute('data-transcodekey') || '').toLowerCase();
      sources.push({
        url: normalized,
        isMp3: transcodeKey === 'mp3' || type.includes('mpeg') || /\.mp3(\?|$)/i.test(normalized),
        isOgg: transcodeKey === 'ogg' || type.includes('ogg') || /\.ogg(\?|$)/i.test(normalized),
      });
    });

    if (sources.length === 0) return;

    // Prefer .mp3 for Safari/iOS compatibility; retain .ogg as fallback
    const mp3Source = sources.find((s) => s.isMp3);
    const oggSource = sources.find((s) => s.isOgg);
    const primaryUrl = mp3Source?.url || sources[0].url;
    const fallbackUrl =
      mp3Source && oggSource && oggSource.url !== primaryUrl ? oggSource.url : undefined;

    if (seenUrls.has(primaryUrl)) return;
    seenUrls.add(primaryUrl);

    // Extract regional label from enclosing <tr> or <li>
    const rowOrItem = audioEl.closest('tr') || audioEl.closest('li');
    let contextText = '';
    if (rowOrItem) {
      const clone = rowOrItem.cloneNode(true) as Element;
      clone.querySelectorAll('audio, .mw-editsection, script, style').forEach((n) => n.remove());
      contextText = (clone.textContent || '').replace(/\s+/g, ' ').trim();
    }

    // Also inspect ancestor <li> in case audio is nested under a "(Portugal)" parent item
    const parentLi = rowOrItem?.parentElement?.closest('li');
    let parentContext = '';
    if (parentLi) {
      const clone = parentLi.cloneNode(true) as Element;
      clone.querySelectorAll('ul, ol, table, audio').forEach((n) => n.remove());
      parentContext = (clone.textContent || '').replace(/\s+/g, ' ').trim();
    }

    const mwTitle = audioEl.getAttribute('data-mwtitle') || primaryUrl;
    const combinedSignal = `${parentContext} ${contextText} ${mwTitle}`;
    const variety = classifyVariety(combinedSignal);
    const label = formatRegionLabel(contextText || parentContext, variety, mwTitle);

    const durationRaw = audioEl.getAttribute('data-durationhint');
    const durationHint = durationRaw ? Number(durationRaw) || undefined : undefined;

    audios.push({
      id: `wikt-audio-${idx}`,
      url: primaryUrl,
      fallbackUrl,
      label,
      variety,
      durationHint,
    });
  });

  // Sort strictly: Portugal / PT-PT first (with Lisbon prioritized), generic second, Brazil last
  audios.sort((a, b) => {
    const rankDiff = varietyRank(a.variety) - varietyRank(b.variety);
    if (rankDiff !== 0) return rankDiff;
    const aLisbon = /lisbo|portugal/i.test(a.label) ? 0 : 1;
    const bLisbon = /lisbo|portugal/i.test(b.label) ? 0 : 1;
    return aLisbon - bLisbon;
  });

  return audios;
}

function extractIpasFromSection(elements: Element[]): WiktionaryIpa[] {
  const ipas: WiktionaryIpa[] = [];
  const seen = new Set<string>();

  const readLiQualifier = (li: Element | null): string => {
    if (!li) return '';
    const clone = li.cloneNode(true) as Element;
    clone.querySelectorAll('ul, ol, .IPA, audio, table, .mw-editsection').forEach((n) => n.remove());
    return (clone.textContent || '')
      .replace(/IPA\s*\(key\)\s*:?/gi, '')
      .replace(/\bIPA\b\s*:?/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  };

  for (const el of elements) {
    const ipaSpans = Array.from(el.querySelectorAll('.IPA'));
    for (const span of ipaSpans) {
      const ipaText = (span.textContent || '').trim();
      if (!ipaText || (!ipaText.includes('/') && !ipaText.includes('['))) continue;

      const li = span.closest('li');
      const ownQualifier = readLiQualifier(li);
      const parentLi = li?.parentElement?.closest('li') || null;
      const parentQualifier = readLiQualifier(parentLi);
      const grandParentLi = parentLi?.parentElement?.closest('li') || null;
      const grandParentQualifier = readLiQualifier(grandParentLi);

      const combined = [grandParentQualifier, parentQualifier, ownQualifier]
        .filter(Boolean)
        .join(' · ');

      const variety = classifyVariety(combined);
      const label = formatRegionLabel(ownQualifier || parentQualifier || grandParentQualifier, variety, '');

      const dedupeKey = `${variety}|${ipaText}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      ipas.push({
        ipa: ipaText,
        label: label === 'Portugués' ? 'General' : label,
        variety,
      });
    }
  }

  ipas.sort((a, b) => {
    const rankDiff = varietyRank(a.variety) - varietyRank(b.variety);
    if (rankDiff !== 0) return rankDiff;
    const aLisbon = /lisbo|portugal/i.test(a.label) ? 0 : 1;
    const bLisbon = /lisbo|portugal/i.test(b.label) ? 0 : 1;
    return aLisbon - bLisbon;
  });

  return ipas;
}

function collectInlineTokens(
  node: Node,
  tokens: WiktionaryToken[],
  lemmaLinks: Set<string>,
  style: { italic?: boolean; bold?: boolean; inFormOf?: boolean } = {}
): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent || '';
    if (text) {
      tokens.push({
        text,
        italic: style.italic,
        bold: style.bold,
      });
    }
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  // Skip block/nested or noisy elements inside an <li> definition
  if (
    tag === 'dl' ||
    tag === 'ul' ||
    tag === 'ol' ||
    tag === 'table' ||
    tag === 'audio' ||
    tag === 'sup' ||
    el.classList.contains('citation-whole') ||
    el.classList.contains('HQToggle') ||
    el.classList.contains('maintenance-line') ||
    el.classList.contains('mw-empty-elt') ||
    el.classList.contains('usage-label-sense')
  ) {
    return;
  }

  const nextInFormOf =
    style.inFormOf ||
    el.classList.contains('form-of-definition') ||
    el.classList.contains('form-of-definition-link');

  if (tag === 'a') {
    const linkText = (el.textContent || '').trim();
    if (!linkText) return;
    const parsed = extractWikiLinkTarget(el.getAttribute('href'));
    if (parsed.target) {
      if (nextInFormOf) {
        lemmaLinks.add(parsed.target);
      }
      tokens.push({
        text: linkText,
        wikiTarget: parsed.target,
        italic: style.italic,
        bold: style.bold || nextInFormOf,
      });
    } else {
      tokens.push({
        text: linkText,
        italic: style.italic,
        bold: style.bold,
      });
    }
    return;
  }

  const nextStyle = {
    italic: style.italic || tag === 'i' || tag === 'em',
    bold: style.bold || tag === 'b' || tag === 'strong',
    inFormOf: nextInFormOf,
  };

  for (const child of Array.from(el.childNodes)) {
    collectInlineTokens(child, tokens, lemmaLinks, nextStyle);
  }
}

function parseDefinitionItem(li: Element, depth = 0): WiktionaryDefinition | null {
  // Extract usage/region tags from .usage-label-sense
  const tags: string[] = [];
  const labelSpans = Array.from(li.children).filter((child) =>
    child.classList.contains('usage-label-sense')
  );
  // Also catch nested .ib-content inside direct .usage-label-sense
  for (const span of labelSpans) {
    const raw = (span.textContent || '')
      .replace(/^\s*\(/, '')
      .replace(/\)\s*$/, '')
      .trim();
    raw
      .split(/[,;]\s*/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && t.length <= 36)
      .forEach((t) => {
        if (!tags.includes(t)) tags.push(t);
      });
  }

  // Extract usage examples from direct <dl>
  const examples: WiktionaryExample[] = [];
  const dlChildren = Array.from(li.children).filter((child) => child.tagName === 'DL');
  for (const dl of dlChildren) {
    const exampleNodes = Array.from(dl.querySelectorAll('.h-usage-example, dd'));
    for (const exNode of exampleNodes) {
      if (examples.length >= 2) break;
      // Avoid duplicates if dd contains .h-usage-example
      if (exNode.tagName === 'DD' && exNode.querySelector('.h-usage-example')) continue;
      const ptEl = exNode.querySelector('.e-example');
      const trEl = exNode.querySelector('.e-translation');
      if (ptEl) {
        const ptText = (ptEl.textContent || '').replace(/\s+/g, ' ').trim();
        const trText = trEl ? (trEl.textContent || '').replace(/\s+/g, ' ').trim() : undefined;
        if (ptText) {
          examples.push({ pt: ptText, translation: trText });
        }
      }
    }
  }

  // Extract inline tokens with clickable wiki links
  const tokens: WiktionaryToken[] = [];
  const lemmaLinks = new Set<string>();
  for (const child of Array.from(li.childNodes)) {
    collectInlineTokens(child, tokens, lemmaLinks);
  }

  // Collapse excess whitespace in tokens
  const cleanedTokens: WiktionaryToken[] = [];
  for (const tok of tokens) {
    const normalizedText = tok.text.replace(/\s+/g, ' ');
    if (!normalizedText) continue;
    cleanedTokens.push({ ...tok, text: normalizedText });
  }

  const plainText = cleanedTokens
    .map((t) => t.text)
    .join('')
    .replace(/\s+([.,;:!?])/g, '$1')
    .trim();

  // Extract nested sub-definitions (up to 1 level deep, max 3 items)
  const subDefinitions: WiktionaryDefinition[] = [];
  if (depth < 1) {
    const nestedOl = Array.from(li.children).find((c) => c.tagName === 'OL');
    if (nestedOl) {
      const subLis = Array.from(nestedOl.children).filter((c) => c.tagName === 'LI').slice(0, 3);
      for (const subLi of subLis) {
        const parsed = parseDefinitionItem(subLi, depth + 1);
        if (parsed) subDefinitions.push(parsed);
      }
    }
  }

  if (!plainText && subDefinitions.length === 0) return null;

  return {
    tokens: cleanedTokens,
    plainText,
    tags,
    examples,
    lemmaLinks: Array.from(lemmaLinks),
    subDefinitions,
  };
}

function extractRelatedTermsFromElements(
  elements: Element[]
): { text: string; wikiTarget?: string }[] {
  const results: { text: string; wikiTarget?: string }[] = [];
  const seen = new Set<string>();

  for (const el of elements) {
    const links = Array.from(el.querySelectorAll('a[href^="/wiki/"]'));
    for (const a of links) {
      if (results.length >= 24) return results;
      const text = (a.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text || text.length > 50) continue;
      const parsed = extractWikiLinkTarget(a.getAttribute('href'));
      if (!parsed.target) continue;
      const key = parsed.target.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({ text, wikiTarget: parsed.target });
    }
  }

  return results;
}

/**
 * Strictly sanitizes raw MediaWiki Portuguese section HTML for safe rendering
 * inside the "Artículo PT completo" tab, rewriting internal links to navigate
 * inside the drawer, normalizing Wikimedia audio URLs (.mp3 first), and converting
 * collapsed conjugation boxes into native <details>/<summary> elements.
 */
export function sanitizeWiktionaryHtml(rawHtml: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  const root = doc.querySelector('.mw-parser-output') || doc.body;

  // 1. Remove dangerous or noisy elements completely
  root
    .querySelectorAll(
      [
        'script',
        'style',
        'iframe',
        'object',
        'embed',
        'form',
        'input',
        'textarea',
        'select',
        'button',
        'meta',
        'link',
        'base',
        'noscript',
        '.mw-editsection',
        '.noprint',
        '.catlinks',
        '.maintenance-line',
        '.HQToggle',
        '.request-box',
        '.mw-empty-elt',
        '.mw-jump-link',
      ].join(',')
    )
    .forEach((el) => el.remove());

  // Remove the top-level "Portuguese" h2 heading since drawer header already displays the word
  const firstChild = root.firstElementChild;
  if (firstChild) {
    const info = getHeadingInfo(firstChild);
    if (info && info.level === 2 && info.text.toLowerCase() === 'portuguese') {
      firstChild.remove();
    }
  }

  // 2. Convert MediaWiki JS-dependent collapsible frames (.NavFrame, .vsSwitcher) into native <details>
  root.querySelectorAll('.NavFrame').forEach((frame) => {
    const head = frame.querySelector('.NavHead');
    const content = frame.querySelector('.NavContent');
    if (!head || !content) return;

    const details = doc.createElement('details');
    details.setAttribute('data-wikt-collapsible', 'true');
    const summary = doc.createElement('summary');
    summary.textContent = (head.textContent || 'Tabla de conjugación / detalles')
      .replace(/\s+/g, ' ')
      .trim();
    details.appendChild(summary);

    const bodyWrapper = doc.createElement('div');
    bodyWrapper.setAttribute('data-wikt-table-scroll', 'true');
    while (content.firstChild) {
      bodyWrapper.appendChild(content.firstChild);
    }
    details.appendChild(bodyWrapper);
    frame.replaceWith(details);
  });

  root.querySelectorAll('.vsSwitcher').forEach((switcher) => {
    const toggle = switcher.querySelector('.vsToggleElement');
    const hidden = switcher.querySelector('.vsHide');
    if (!hidden) return;

    const details = doc.createElement('details');
    details.setAttribute('data-wikt-collapsible', 'true');
    const summary = doc.createElement('summary');
    summary.textContent = (toggle?.textContent || 'Ver más detalles').replace(/\s+/g, ' ').trim();
    details.appendChild(summary);

    const bodyWrapper = doc.createElement('div');
    bodyWrapper.setAttribute('data-wikt-table-scroll', 'true');
    while (hidden.firstChild) {
      bodyWrapper.appendChild(hidden.firstChild);
    }
    details.appendChild(bodyWrapper);
    switcher.replaceWith(details);
  });

  // 3. Wrap standalone <table> elements in a horizontal scroll container so conjugation tables fit cleanly
  root.querySelectorAll('table').forEach((table) => {
    if (table.parentElement?.getAttribute('data-wikt-table-scroll') === 'true') return;
    const wrapper = doc.createElement('div');
    wrapper.setAttribute('data-wikt-table-scroll', 'true');
    table.parentNode?.insertBefore(wrapper, table);
    wrapper.appendChild(table);
  });

  // 4. Normalize <audio> sources: prepend https: and place .mp3 before .ogg for Safari/iOS
  root.querySelectorAll('audio').forEach((audio) => {
    const sources = Array.from(audio.querySelectorAll('source'));
    const validSources: Element[] = [];
    for (const source of sources) {
      const src = source.getAttribute('src');
      if (!src) {
        source.remove();
        continue;
      }
      const normalized = normalizeWikimediaUrl(src);
      if (!normalized.startsWith('https://')) {
        source.remove();
        continue;
      }
      source.setAttribute('src', normalized);
      validSources.push(source);
    }

    // Reorder .mp3 first
    validSources.sort((a, b) => {
      const aMp3 = /\.mp3(\?|$)/i.test(a.getAttribute('src') || '') ? 0 : 1;
      const bMp3 = /\.mp3(\?|$)/i.test(b.getAttribute('src') || '') ? 0 : 1;
      return aMp3 - bMp3;
    });
    for (const source of validSources) {
      audio.appendChild(source);
    }

    const directSrc = audio.getAttribute('src');
    if (directSrc) {
      const normalized = normalizeWikimediaUrl(directSrc);
      if (normalized.startsWith('https://')) {
        audio.setAttribute('src', normalized);
      } else {
        audio.removeAttribute('src');
      }
    }

    audio.setAttribute('controls', '');
    audio.setAttribute('preload', 'none');
  });

  // 5. Rewrite <a> links & neutralize redlinks / dangerous URLs
  root.querySelectorAll('a').forEach((a) => {
    const href = a.getAttribute('href');
    const parsed = extractWikiLinkTarget(href);

    if (parsed.isRedlink) {
      const span = doc.createElement('span');
      span.setAttribute('data-wikt-redlink', 'true');
      span.textContent = a.textContent || '';
      a.replaceWith(span);
      return;
    }

    if (parsed.target) {
      a.setAttribute('href', '#wiktionary');
      a.setAttribute('data-wiki-word', parsed.target);
      a.removeAttribute('target');
      a.removeAttribute('rel');
      return;
    }

    if (parsed.externalUrl) {
      a.setAttribute('href', parsed.externalUrl);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
      return;
    }

    // Unsafe or fragment-only anchor -> unwrap into span
    const span = doc.createElement('span');
    span.textContent = a.textContent || '';
    a.replaceWith(span);
  });

  // 6. Sanitize <img> tags (strip tiny decorative UI icons, normalize Wikimedia https URLs)
  root.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || '';
    const normalized = normalizeWikimediaUrl(src);
    const width = Number(img.getAttribute('width') || '0');
    if (!normalized.startsWith('https://upload.wikimedia.org/') || (width > 0 && width <= 28)) {
      img.remove();
      return;
    }
    img.setAttribute('src', normalized);
    img.setAttribute('loading', 'lazy');
    img.removeAttribute('srcset');
  });

  // 7. Strip all event handlers (on*), inline styles, and unsafe attributes across every node
  const allowedAttrs = new Set([
    'href',
    'target',
    'rel',
    'src',
    'type',
    'controls',
    'preload',
    'colspan',
    'rowspan',
    'scope',
    'alt',
    'title',
    'loading',
    'open',
    'data-wiki-word',
    'data-wikt-collapsible',
    'data-wikt-table-scroll',
    'data-wikt-redlink',
  ]);

  root.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || !allowedAttrs.has(name)) {
        el.removeAttribute(attr.name);
        continue;
      }
      if ((name === 'href' || name === 'src') && /^(javascript|vbscript|data):/i.test(attr.value.trim())) {
        el.removeAttribute(attr.name);
      }
    }
  });

  return root.innerHTML;
}

/**
 * Parses the raw Portuguese section HTML from en.wiktionary.org into structured
 * Resumen data + sanitized full article HTML.
 */
export function parsePortugueseSectionHtml(
  rawHtml: string,
  requestedWord: string,
  resolvedWord: string
): WiktionaryEntry {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  const root = doc.querySelector('.mw-parser-output') || doc.body;

  const audios = extractAudiosFromDoc(root);
  const ipas: WiktionaryIpa[] = [];
  const entries: WiktionaryPosEntry[] = [];
  const etymologies: string[] = [];
  const relatedGroups: WiktionaryRelatedGroup[] = [];

  // Walk top-level children of .mw-parser-output by section heading
  type SectionBucket = {
    heading: string;
    level: number;
    elements: Element[];
  };

  const buckets: SectionBucket[] = [];
  let currentBucket: SectionBucket | null = null;

  for (const child of Array.from(root.children)) {
    const headingInfo = getHeadingInfo(child);
    if (headingInfo) {
      if (headingInfo.level === 2 && headingInfo.text.toLowerCase() === 'portuguese') {
        continue;
      }
      currentBucket = {
        heading: headingInfo.text,
        level: headingInfo.level,
        elements: [],
      };
      buckets.push(currentBucket);
    } else if (currentBucket) {
      currentBucket.elements.push(child);
    }
  }

  let currentEtymologyLabel: string | undefined;
  let lastPosEntry: WiktionaryPosEntry | null = null;

  for (const bucket of buckets) {
    const headingLower = bucket.heading.toLowerCase().trim();

    // Etymology
    if (headingLower.startsWith('etymology')) {
      currentEtymologyLabel = bucket.heading;
      const textParts = bucket.elements
        .filter((el) => el.tagName === 'P')
        .map((el) => {
          const clone = el.cloneNode(true) as Element;
          clone.querySelectorAll('sup, .mw-editsection').forEach((n) => n.remove());
          return (clone.textContent || '').replace(/\s+/g, ' ').trim();
        })
        .filter(Boolean);

      if (textParts.length > 0) {
        const prefix = bucket.heading !== 'Etymology' ? `${bucket.heading}: ` : '';
        etymologies.push(`${prefix}${textParts.join(' ')}`);
      }
      continue;
    }

    // Pronunciation -> collect IPA
    if (headingLower === 'pronunciation') {
      const sectionIpas = extractIpasFromSection(bucket.elements);
      for (const item of sectionIpas) {
        if (!ipas.some((existing) => existing.ipa === item.ipa && existing.variety === item.variety)) {
          ipas.push(item);
        }
      }
      continue;
    }

    // Usage notes -> attach to the immediately preceding POS entry
    if (headingLower === 'usage notes' && lastPosEntry) {
      const notes = bucket.elements
        .map((el) => {
          const clone = el.cloneNode(true) as Element;
          clone.querySelectorAll('sup, .mw-editsection').forEach((n) => n.remove());
          return (clone.textContent || '').replace(/\s+/g, ' ').trim();
        })
        .filter((t) => t.length > 0);
      lastPosEntry.usageNotes.push(...notes.slice(0, 2));
      continue;
    }

    // Related / Derived / Synonyms / Antonyms
    if (RELATED_GROUP_SPANISH_MAP[headingLower]) {
      const terms = extractRelatedTermsFromElements(bucket.elements);
      if (terms.length > 0) {
        const existingGroup = relatedGroups.find((g) => g.group.toLowerCase() === headingLower);
        if (existingGroup) {
          for (const t of terms) {
            if (!existingGroup.terms.some((x) => x.text.toLowerCase() === t.text.toLowerCase())) {
              existingGroup.terms.push(t);
            }
          }
        } else {
          relatedGroups.push({
            group: bucket.heading,
            groupEs: RELATED_GROUP_SPANISH_MAP[headingLower],
            terms,
          });
        }
      }
      continue;
    }

    // Part of Speech section
    const posEs = POS_SPANISH_MAP[headingLower];
    if (posEs) {
      let headword: string | undefined;
      const definitions: WiktionaryDefinition[] = [];

      for (const el of bucket.elements) {
        if (!headword && el.tagName === 'P' && (el.querySelector('.headword, .headword-line') || el.querySelector('strong'))) {
          const clone = el.cloneNode(true) as Element;
          clone.querySelectorAll('sup, .mw-editsection').forEach((n) => n.remove());
          const hwText = (clone.textContent || '').replace(/\s+/g, ' ').trim();
          if (hwText && hwText.length <= 160) {
            headword = hwText;
          }
        }

        if (el.tagName === 'OL') {
          const lis = Array.from(el.children).filter((c) => c.tagName === 'LI');
          for (const li of lis) {
            const parsedDef = parseDefinitionItem(li, 0);
            if (parsedDef) definitions.push(parsedDef);
          }
        }
      }

      if (definitions.length > 0) {
        const posEntry: WiktionaryPosEntry = {
          partOfSpeech: bucket.heading,
          partOfSpeechEs: posEs,
          headword,
          etymologyLabel: currentEtymologyLabel,
          definitions,
          usageNotes: [],
        };
        entries.push(posEntry);
        lastPosEntry = posEntry;
      }
    }
  }

  // Fallback IPA scan across whole root if Pronunciation wasn't a dedicated heading
  if (ipas.length === 0) {
    ipas.push(...extractIpasFromSection([root]));
  } else {
    ipas.sort((a, b) => varietyRank(a.variety) - varietyRank(b.variety));
  }

  const normalizedRequested = cleanPortugueseWord(requestedWord).toLowerCase();
  const normalizedResolved = resolvedWord.trim().toLowerCase();
  const redirectedFrom =
    normalizedRequested && normalizedRequested !== normalizedResolved
      ? cleanPortugueseWord(requestedWord)
      : undefined;

  return {
    requestedWord,
    resolvedWord,
    redirectedFrom,
    wikiUrl: `${WIKTIONARY_WIKI_BASE}${encodeURIComponent(resolvedWord.replace(/ /g, '_'))}#Portuguese`,
    audios,
    ipas,
    entries,
    etymologies,
    relatedGroups,
    sanitizedFullHtml: sanitizeWiktionaryHtml(rawHtml),
    fetchedAt: Date.now(),
  };
}

/**
 * Looks up a Portuguese word in English Wiktionary, with in-memory caching,
 * in-flight deduplication, and automatic Portuguese enclitic/compound/casing fallback.
 */
export async function lookupPortugueseWord(
  rawWord: string,
  options?: { bypassCache?: boolean; signal?: AbortSignal }
): Promise<WiktionaryLookupResult> {
  const cleanedWord = cleanPortugueseWord(rawWord);
  if (!cleanedWord) {
    return {
      status: 'not_found',
      requestedWord: rawWord,
      cleanedWord: '',
      triedCandidates: [],
      errorMessage: 'Introduce una palabra en portugués para buscar.',
    };
  }

  const cacheKey = buildCacheKey(cleanedWord);
  if (!options?.bypassCache && entryCache.has(cacheKey)) {
    return entryCache.get(cacheKey)!;
  }

  if (!options?.bypassCache && inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey)!;
  }

  const promise = (async (): Promise<WiktionaryLookupResult> => {
    const candidates = generateLookupCandidates(cleanedWord);
    const triedCandidates: string[] = [];

    for (const candidate of candidates) {
      triedCandidates.push(candidate);

      const sectionLookup = await fetchPortugueseSectionIndex(candidate, options?.signal);
      if (sectionLookup.networkError) {
        return {
          status: 'error',
          requestedWord: rawWord,
          cleanedWord,
          triedCandidates,
          errorMessage: sectionLookup.networkError,
          isRateLimited: sectionLookup.rateLimited,
        };
      }

      if (!sectionLookup.found || !sectionLookup.sectionIndex || !sectionLookup.resolvedTitle) {
        continue;
      }

      const htmlLookup = await fetchSectionHtml(
        sectionLookup.resolvedTitle,
        sectionLookup.sectionIndex,
        options?.signal
      );

      if (htmlLookup.networkError || !htmlLookup.html) {
        return {
          status: 'error',
          requestedWord: rawWord,
          cleanedWord,
          triedCandidates,
          errorMessage: htmlLookup.networkError || 'Error al cargar la entrada.',
          isRateLimited: htmlLookup.rateLimited,
        };
      }

      const entry = parsePortugueseSectionHtml(
        htmlLookup.html,
        cleanedWord,
        sectionLookup.resolvedTitle
      );

      const result: WiktionaryLookupResult = {
        status: 'found',
        requestedWord: rawWord,
        cleanedWord,
        triedCandidates,
        entry,
      };
      entryCache.set(cacheKey, result);
      // Also cache under resolved word (preserving uppercase proper-noun titles to avoid homograph collisions)
      const resolvedTrimmed = entry.resolvedWord.trim();
      const resolvedStartsUpper =
        resolvedTrimmed.length > 0 &&
        resolvedTrimmed[0] !== resolvedTrimmed[0].toLowerCase() &&
        resolvedTrimmed[0] === resolvedTrimmed[0].toUpperCase();
      const resolvedKey = resolvedStartsUpper ? resolvedTrimmed : buildCacheKey(resolvedTrimmed);
      if (resolvedKey !== cacheKey && !entryCache.has(resolvedKey)) {
        entryCache.set(resolvedKey, {
          ...result,
          requestedWord: entry.resolvedWord,
          cleanedWord: entry.resolvedWord,
          entry: { ...entry, requestedWord: entry.resolvedWord, redirectedFrom: undefined },
        });
      }
      return result;
    }

    const notFoundResult: WiktionaryLookupResult = {
      status: 'not_found',
      requestedWord: rawWord,
      cleanedWord,
      triedCandidates,
    };
    entryCache.set(cacheKey, notFoundResult);
    return notFoundResult;
  })();

  inFlightRequests.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}

export function clearWiktionaryCache(): void {
  entryCache.clear();
}
