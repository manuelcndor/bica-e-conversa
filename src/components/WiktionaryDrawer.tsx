import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  ExternalLink,
  Play,
  RotateCw,
  Search,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useCourse } from '../context/CourseContext';
import { stopCurrentAudio } from '../utils/audioEngine';
import { PortugueseText } from './PortugueseText';
import {
  buildWiktionaryPhraseKey,
  cleanPortugueseWord,
  lookupPortugueseWord,
  type WiktionaryAudio,
  type WiktionaryDefinition,
  type WiktionaryEntry,
  type WiktionaryLookupResult,
} from '../utils/wiktionaryApi';

export interface WiktionaryDrawerProps {
  /** Whether the Notion Side-Peek drawer is currently open */
  isOpen: boolean;
  /** Portuguese word to inspect (or null/empty to open directly on the search input) */
  word: string | null;
  /** Called when the user dismisses the drawer (Esc, backdrop, or X button) */
  onClose: () => void;
  /** Optional callback invoked when navigating to another word inside the drawer */
  onNavigateWord?: (word: string) => void;
}

type DrawerTab = 'summary' | 'full';

const RECENT_KEY = 'bica.recentWords';

function readRecentWords(): string[] {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter(word => typeof word === 'string').slice(0, 8) : [];
  } catch {
    return [];
  }
}

const SUGGESTED_PT_WORDS = [
  'bica',
  'desenrascar',
  'fixe',
  'pá',
  'pequeno-almoço',
  'saudade',
  'pois',
  'tasca',
];

export const WiktionaryDrawer: React.FC<WiktionaryDrawerProps> = ({
  isOpen,
  word,
  onClose,
  onNavigateWord,
}) => {
  const { savedPhrases, toggleSavePhrase } = useCourse();

  const [activeWord, setActiveWord] = useState<string>('');
  const [recent, setRecent] = useState(readRecentWords);
  const [history, setHistory] = useState<string[]>([]);
  const [searchInput, setSearchInput] = useState<string>('');
  const [activeTab, setActiveTab] = useState<DrawerTab>('summary');
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<WiktionaryLookupResult | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  // Collapsible toggles in Resumen
  const [showBrPronunciation, setShowBrPronunciation] = useState<boolean>(false);
  const [showEtymology, setShowEtymology] = useState<boolean>(false);
  const [showRelated, setShowRelated] = useState<boolean>(false);

  // Wikimedia Commons audio state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [audioErrorId, setAudioErrorId] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const fullHtmlContainerRef = useRef<HTMLDivElement | null>(null);
  const prevOpenRef = useRef<boolean>(false);
  const prevWordPropRef = useRef<string | null>(null);

  const stopCommonsAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingAudioId(null);

    // Also pause any inline <audio> playing inside "Artículo PT completo"
    if (fullHtmlContainerRef.current) {
      fullHtmlContainerRef.current.querySelectorAll('audio').forEach((el) => {
        if (!el.paused) {
          el.pause();
          el.currentTime = 0;
        }
      });
    }
  }, []);

  // Sync incoming isOpen + word props into internal activeWord & history stack
  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    const prevWordProp = prevWordPropRef.current;
    prevOpenRef.current = isOpen;
    prevWordPropRef.current = word;

    if (!isOpen) {
      stopCommonsAudio();
      return;
    }

    const cleanedProp = word ? cleanPortugueseWord(word) : '';

    if (!wasOpen) {
      // Fresh open: reset history stack and open to the requested word (or blank search)
      setHistory([]);
      setActiveTab('summary');
      setShowBrPronunciation(false);
      setShowEtymology(false);
      setShowRelated(false);
      setAudioErrorId(null);
      setActiveWord(cleanedProp);
      setSearchInput(cleanedProp);
      if (!cleanedProp) {
        setResult(null);
        setLoading(false);
      }
      return;
    }

    // Already open and parent changed word prop
    if (word !== prevWordProp) {
      if (!cleanedProp) {
        window.setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 30);
        return;
      }
      if (cleanedProp !== activeWord) {
        if (activeWord) {
          setHistory((prev) => [...prev.slice(-19), activeWord]);
        }
        setActiveWord(cleanedProp);
        setSearchInput(cleanedProp);
        setActiveTab('summary');
        setShowBrPronunciation(false);
        setShowEtymology(false);
        setShowRelated(false);
      }
    }
  }, [isOpen, word, activeWord, stopCommonsAudio]);

  // Cmd/Ctrl+K focuses and selects quick search while open
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        e.stopPropagation();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopCommonsAudio();
    };
  }, [stopCommonsAudio]);

  // Fetch Wiktionary entry whenever activeWord changes while open
  const fetchWord = useCallback(
    async (targetWord: string, bypassCache = false, signal?: AbortSignal) => {
      const cleaned = cleanPortugueseWord(targetWord);
      if (!cleaned) {
        setResult(null);
        setLoading(false);
        return;
      }

      stopCommonsAudio();
      setAudioErrorId(null);
      setLoading(true);
      try {
        const res = await lookupPortugueseWord(cleaned, { bypassCache, signal });
        if (!signal?.aborted) {
          setResult(res);
          scrollContainerRef.current?.scrollTo({ top: 0 });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!signal?.aborted) {
          setResult({
            status: 'error',
            requestedWord: targetWord,
            cleanedWord: cleaned,
            triedCandidates: [cleaned],
            errorMessage: 'No se pudo consultar Wiktionary en este momento.',
          });
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [stopCommonsAudio]
  );

  useEffect(() => {
    if (!isOpen || !activeWord) return;
    setRecent(words => [activeWord, ...words.filter(word => word !== activeWord)].slice(0, 8));
    const controller = new AbortController();
    void fetchWord(activeWord, false, controller.signal);
    return () => controller.abort();
  }, [isOpen, activeWord, fetchWord]);

  useEffect(() => {
    try {
      sessionStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    } catch {
      // Keep the in-memory list when session storage is disabled.
    }
  }, [recent]);

  const navigateInternal = useCallback(
    (nextWord: string) => {
      const cleaned = cleanPortugueseWord(nextWord);
      if (!cleaned) return;
      stopCommonsAudio();

      if (activeWord && activeWord !== cleaned) {
        setHistory((prev) => [...prev.slice(-19), activeWord]);
      }
      setActiveWord(cleaned);
      setSearchInput(cleaned);
      setActiveTab('summary');
      setShowBrPronunciation(false);
      setShowEtymology(false);
      setShowRelated(false);
      onNavigateWord?.(cleaned);
    },
    [activeWord, onNavigateWord, stopCommonsAudio]
  );

  const handleGoBack = useCallback(() => {
    if (history.length === 0) return;
    stopCommonsAudio();
    const prevWord = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setActiveWord(prevWord);
    setSearchInput(prevWord);
    setActiveTab('summary');
    onNavigateWord?.(prevWord);
  }, [history, onNavigateWord, stopCommonsAudio]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cleanPortugueseWord(searchInput);
    if (!cleaned) return;
    if (cleaned === activeWord) {
      void fetchWord(cleaned, true);
    } else {
      navigateInternal(cleaned);
    }
  };

  const handlePlayCommonsAudio = useCallback(
    (clip: WiktionaryAudio) => {
      setAudioErrorId(null);
      if (playingAudioId === clip.id) {
        stopCommonsAudio();
        return;
      }

      // Stop any active course MP3 and any previous Commons audio
      stopCurrentAudio();
      stopCommonsAudio();

      const startPlayback = (url: string, allowFallback: boolean) => {
        const audio = new Audio(url);
        audio.preload = 'auto';
        audioRef.current = audio;
        setPlayingAudioId(clip.id);

        const cleanup = () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
            setPlayingAudioId(null);
          }
        };

        audio.addEventListener('ended', cleanup, { once: true });
        audio.addEventListener(
          'error',
          () => {
            if (allowFallback && clip.fallbackUrl) {
              startPlayback(clip.fallbackUrl, false);
            } else {
              cleanup();
              setAudioErrorId(clip.id);
            }
          },
          { once: true }
        );

        audio.play().catch(() => {
          if (allowFallback && clip.fallbackUrl) {
            startPlayback(clip.fallbackUrl, false);
          } else {
            cleanup();
            setAudioErrorId(clip.id);
          }
        });
      };

      startPlayback(clip.url, true);
    },
    [playingAudioId, stopCommonsAudio]
  );

  const entry: WiktionaryEntry | undefined = result?.status === 'found' ? result.entry : undefined;

  const lemmas = useMemo(() => {
    if (!entry) return [];
    const links = entry.entries.flatMap(pos => pos.definitions.flatMap(def =>
      [def, ...def.subDefinitions].flatMap(item => item.lemmaLinks)));
    return [...new Set(links)].filter(link => link !== entry.resolvedWord);
  }, [entry]);

  const phraseKey = useMemo(() => {
    return entry ? buildWiktionaryPhraseKey(entry.resolvedWord) : '';
  }, [entry]);

  const isSaved = useMemo(() => {
    if (!phraseKey) return false;
    return savedPhrases.some((p) => p.phraseKey === phraseKey);
  }, [phraseKey, savedPhrases]);

  const handleSaveToNotebook = async () => {
    if (!entry || saving) return;
    setSaving(true);
    try {
      const firstPos = entry.entries[0];
      const firstDef = firstPos?.definitions[0]?.plainText;
      const esMeaning = firstDef
        ? `${firstPos ? `(${firstPos.partOfSpeechEs}) ` : ''}${firstDef}`.slice(0, 235)
        : `Entrada de Wiktionary: ${entry.resolvedWord}`;

      const ptIpa = entry.ipas.find((i) => i.variety === 'pt-pt') || entry.ipas[0];
      const pronunciationTip = ptIpa
        ? `${ptIpa.variety === 'pt-pt' ? 'PT-PT' : ptIpa.label}: ${ptIpa.ipa}`.slice(0, 290)
        : undefined;

      await toggleSavePhrase({
        phraseKey,
        ptPt: entry.resolvedWord,
        esMeaning,
        pronunciationTip,
        category: 'Wiktionary',
      });
    } finally {
      setSaving(false);
    }
  };

  // Partition audios & IPAs into Portugal/General vs Brazil
  const ptAudios = useMemo(
    () => (entry ? entry.audios.filter((a) => a.variety !== 'pt-br') : []),
    [entry]
  );
  const brAudios = useMemo(
    () => (entry ? entry.audios.filter((a) => a.variety === 'pt-br') : []),
    [entry]
  );
  const ptIpas = useMemo(
    () => (entry ? entry.ipas.filter((i) => i.variety !== 'pt-br') : []),
    [entry]
  );
  const brIpas = useMemo(
    () => (entry ? entry.ipas.filter((i) => i.variety === 'pt-br') : []),
    [entry]
  );

  const hasPtPronunciation = ptAudios.length > 0 || ptIpas.length > 0;
  const hasBrPronunciation = brAudios.length > 0 || brIpas.length > 0;

  // Delegated click handler inside "Artículo PT completo" for internal /wiki/ navigation
  const handleFullHtmlClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const anchor = target?.closest('a[data-wiki-word]') as HTMLAnchorElement | null;
    if (!anchor) return;
    const wikiWord = anchor.getAttribute('data-wiki-word');
    if (!wikiWord) return;
    e.preventDefault();
    e.stopPropagation();
    navigateInternal(wikiWord);
  };

  // Coordinate native <audio controls> playback inside "Artículo PT completo"
  const handleFullHtmlPlayCapture = (e: React.SyntheticEvent<HTMLDivElement>) => {
    const target = e.target;
    if (!(target instanceof HTMLAudioElement)) return;
    stopCurrentAudio();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingAudioId(null);
    if (fullHtmlContainerRef.current) {
      fullHtmlContainerRef.current.querySelectorAll('audio').forEach((el) => {
        if (el !== target && !el.paused) {
          el.pause();
          el.currentTime = 0;
        }
      });
    }
  };

  const renderDefinition = (def: WiktionaryDefinition, index: number, isSub = false) => {
    return (
      <li key={index} className={isSub ? 'text-[13px] text-[#37352F] space-y-1' : 'space-y-1.5'}>
        <div className="leading-[1.55] text-[14px] text-[#37352F]">
          {def.tags.length > 0 && (
            <span className="inline-flex flex-wrap items-center gap-1 mr-1.5 align-baseline">
              {def.tags.map((tag, tagIdx) => {
                const isPortugalTag = /\b(portugal|lisbon|lisboa|european|northern portugal|beira)\b/i.test(
                  tag
                );
                return (
                  <span
                    key={tagIdx}
                    className={`inline-block rounded-[4px] px-1.5 py-[1px] text-[11px] font-medium border ${
                      isPortugalTag
                        ? 'bg-[#E7F3F8] text-[#1D5A8A] border-[#C9E1EE]'
                        : 'bg-[#F7F6F3] text-[#6F6E69] border-[#E9E9E7]'
                    }`}
                  >
                    {tag}
                  </span>
                );
              })}
            </span>
          )}

          {def.tokens.map((tok, tokIdx) => {
            const textClass = `${tok.italic ? 'italic' : ''} ${tok.bold ? 'font-semibold text-[#1A1A1A]' : ''}`.trim();
            if (tok.wikiTarget) {
              return (
                <button
                  key={tokIdx}
                  type="button"
                  onClick={() => navigateInternal(tok.wikiTarget!)}
                  className={`inline text-left text-[#2383E2] hover:text-[#1A6EC4] hover:underline underline-offset-2 cursor-pointer ${textClass}`}
                >
                  {tok.text}
                </button>
              );
            }
            return (
              <span key={tokIdx} className={textClass || undefined}>
                {tok.text}
              </span>
            );
          })}
        </div>

        {/* Usage examples */}
        {def.examples.length > 0 && (
          <div className="space-y-1.5 pl-2.5 border-l-2 border-[#E9E9E7] mt-1.5">
            {def.examples.map((ex, exIdx) => (
              <div key={exIdx} className="text-[13px] leading-snug">
                <p className="phrase phrase-compact">
                  <PortugueseText text={ex.pt} onWordClick={navigateInternal} />
                </p>
                {ex.translation && <p className="text-[#6F6E69] mt-0.5">{ex.translation}</p>}
              </div>
            ))}
          </div>
        )}

        {/* Sub-definitions */}
        {def.subDefinitions.length > 0 && (
          <ol className="list-[lower-alpha] pl-5 pt-1 space-y-1.5">
            {def.subDefinitions.map((sub, subIdx) => renderDefinition(sub, subIdx, true))}
          </ol>
        )}
      </li>
    );
  };

  const renderAudioRow = (clip: WiktionaryAudio) => {
    const isPlaying = playingAudioId === clip.id;
    const hasError = audioErrorId === clip.id;
    return (
      <div
        key={clip.id}
        className="flex items-center justify-between gap-2 rounded-[10px] border border-[#E6DCC6] bg-[#FFFDF8] px-3 py-2"
      >
        <div className="min-w-0 flex items-center gap-2">
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
              clip.variety === 'pt-pt'
                ? 'bg-[#E8F0FA] text-azul'
                : clip.variety === 'pt-br'
                ? 'bg-[#E7F2EA] text-[#26613E]'
                : 'bg-[#F3ECDD] text-[#5F5A4F]'
            }`}
          >
            {clip.variety === 'pt-pt' ? 'PT-PT' : clip.variety === 'pt-br' ? 'PT-BR' : 'PT'}
          </span>
          <div className="min-w-0">
            <p className="text-[13px] text-[#2B3140] truncate">{clip.label}</p>
            {hasError && (
              <p className="text-[11px] text-[#A4381C]">Audio no disponible en este navegador</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => handlePlayCommonsAudio(clip)}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-[12px] font-semibold transition cursor-pointer ${
            isPlaying
              ? 'bg-[#C4532D] text-white border-[#C4532D]'
              : 'bg-[#13468F] text-[#FFFDF8] border-[#13468F] hover:bg-[#0D346E]'
          }`}
          aria-label={isPlaying ? `Detener audio ${clip.label}` : `Escuchar audio ${clip.label}`}
        >
          {isPlaying ? (
            <>
              <Square className="h-3 w-3 fill-current" />
              <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
                <span className="w-[2px] h-3 bg-current audio-bar" style={{ animationDelay: '0ms' }} />
                <span className="w-[2px] h-3 bg-current audio-bar" style={{ animationDelay: '160ms' }} />
                <span className="w-[2px] h-3 bg-current audio-bar" style={{ animationDelay: '320ms' }} />
              </span>
              <span>Detener</span>
            </>
          ) : (
            <>
              <Play className="h-3 w-3 fill-current" />
              <span>Escuchar</span>
            </>
          )}
        </button>
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="presentation">
      {/* Warm translucent backdrop */}
      <div
        className="fixed inset-0 bg-[#16233B]/30 backdrop-blur-[2px] transition-opacity"
        onClick={() => {
          stopCommonsAudio();
          onClose();
        }}
        aria-hidden="true"
      />

      {/* Lisbon Porcelain Side-Peek Panel */}
      <aside
        className="relative z-10 self-end sm:self-stretch flex flex-col w-full sm:w-[448px] max-w-full h-[calc(100%-2.5rem)] sm:h-full mt-auto sm:mt-0 bg-[#FFFDF8] text-[#2B3140] border-t sm:border-t-0 sm:border-l border-[#DFD2B8] rounded-t-[16px] sm:rounded-none shadow-[-10px_0_32px_rgba(22,35,59,0.16)] overflow-hidden"
      >
        <div className="azulejo-strip shrink-0" aria-hidden="true" />
        {/* Top Utility Header */}
        <div className="shrink-0 border-b border-[#E7DECB] px-4 py-3 space-y-2.5 bg-[#FAF5EB]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="inline-flex items-center gap-1 rounded-[8px] px-2 py-1 text-[12.5px] font-semibold text-[#5F5A4F] hover:bg-[#EFE6D4] hover:text-[#16233B] transition cursor-pointer"
                  title={`Volver a "${history[history.length - 1]}"`}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Volver</span>
                </button>
              )}
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-azul truncate">
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#C4532D]" />
                <span className="truncate">Wiktionary · Portugués</span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {entry && (
                <a
                  href={entry.wikiUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-[6px] px-2 py-1 text-[12px] text-[#6F6E69] hover:bg-[#EFEFED] hover:text-[#1A1A1A] transition"
                  title="Abrir entrada en en.wiktionary.org"
                >
                  <span className="hidden sm:inline">Wiktionary</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  stopCommonsAudio();
                  onClose();
                }}
                className="rounded-[6px] p-1.5 text-[#6F6E69] hover:bg-[#EFEFED] hover:text-[#1A1A1A] transition cursor-pointer"
                aria-label="Cerrar diccionario"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Quick Search Bar */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#9B9A97]" />
              <input
                ref={searchInputRef}
                data-initial-focus
                autoFocus
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar palabra en portugués..."
                aria-label="Buscar palabra en portugués en Wiktionary"
                className="w-full rounded-[6px] border border-[#E3E2DF] bg-[#F7F6F3] pl-8 pr-3 py-1.5 text-[13.5px] text-[#1A1A1A] placeholder:text-[#9B9A97] focus:bg-[#FFFFFF] focus:border-[#2383E2] focus:outline-none transition"
              />
            </div>
            <button
              type="submit"
              disabled={!searchInput.trim() || loading}
              className="btn-secondary px-3 py-1.5 text-[13px] disabled:opacity-50 cursor-pointer"
            >
              Buscar
            </button>
          </form>
        </div>

        {/* Scrollable Content Area */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* Empty State (opened via sidebar or shortcut with no word yet) */}
          {!activeWord && !loading && (
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <h2 className="doc-h2 text-[18px]">Inspector de portugués (Wiktionary)</h2>
                <p className="text-[13.5px] text-[#6F6E69] leading-relaxed">
                  Haz clic en cualquier palabra portuguesa del curso o escríbela arriba para ver su
                  pronunciación en Portugal (IPA y audio nativo), definiciones, conjugaciones y
                  etimología.
                </p>
              </div>

              {recent.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-sm font-medium">Consultas recientes</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {recent.map(term => (
                      <button key={term} type="button" onClick={() => navigateInternal(term)}
                        className="btn-secondary px-2.5 py-1 text-sm break-all cursor-pointer">
                        {term}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <div className="space-y-2">
                <p className="text-[11.5px] font-medium uppercase tracking-wider text-[#9B9A97]">
                  Prueba buscar
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_PT_WORDS.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => navigateInternal(sample)}
                      className="rounded-[6px] border border-[#E9E9E7] bg-[#F7F6F3] px-2.5 py-1 text-[13px] text-[#37352F] hover:bg-[#EFEFED] hover:text-[#1A1A1A] transition cursor-pointer"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading && (
            <div className="space-y-4 py-2 animate-pulse" aria-busy="true">
              <div className="space-y-2">
                <div className="h-7 w-40 rounded-[4px] bg-[#EFEFED]" />
                <div className="h-4 w-56 rounded-[4px] bg-[#F7F6F3]" />
              </div>
              <div className="h-10 w-full rounded-[6px] bg-[#F7F6F3]" />
              <div className="space-y-2.5 pt-2">
                <div className="h-4 w-24 rounded-[4px] bg-[#EFEFED]" />
                <div className="h-4 w-full rounded-[4px] bg-[#F7F6F3]" />
                <div className="h-4 w-5/6 rounded-[4px] bg-[#F7F6F3]" />
                <div className="h-4 w-4/6 rounded-[4px] bg-[#F7F6F3]" />
              </div>
            </div>
          )}

          {/* Error State */}
          {!loading && result?.status === 'error' && (
            <div className="rounded-[6px] border border-[#F1D4D4] bg-[#FDEBEB] p-3.5 space-y-2.5">
              <div className="flex items-start gap-2 text-[#9F2F2D]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="space-y-1 text-[13.5px]">
                  <p className="font-medium">No se pudo cargar «{result.cleanedWord}»</p>
                  <p className="text-[#7D2826]">{result.errorMessage}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void fetchWord(activeWord, true)}
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Reintentar</span>
                </button>
                <a
                  href={`https://en.wiktionary.org/wiki/${encodeURIComponent(result.cleanedWord)}#Portuguese`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 text-[12.5px]"
                >
                  <span>Abrir en Wiktionary</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}

          {/* Not Found State */}
          {!loading && result?.status === 'not_found' && (
            <div className="callout-block p-4 space-y-3">
              <div className="space-y-1">
                <h3 className="text-[15px] font-semibold text-[#1A1A1A]">
                  Sin entrada en portugués para «{result.cleanedWord || activeWord}»
                </h3>
                <p className="text-[13px] text-[#6F6E69] leading-relaxed">
                  No encontramos una sección en portugués en English Wiktionary
                  {result.triedCandidates.length > 1
                    ? ` (probamos: ${result.triedCandidates.join(', ')})`
                    : ''}
                  . Prueba buscar el infinitivo o la forma en singular.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://en.wiktionary.org/w/index.php?search=${encodeURIComponent(result.cleanedWord || activeWord)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px]"
                >
                  <span>Buscar en en.wiktionary.org</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}

          {/* Found Entry */}
          {!loading && entry && (
            <div className="space-y-4">
              {/* Redirect Banner (e.g. desenrasca-se -> desenrasca, vê-los -> ver) */}
              {entry.redirectedFrom && (
                <div className="flex items-center gap-2 rounded-[6px] border border-[#E9E9E7] bg-[#F7F6F3] px-3 py-2 text-[12.5px] text-[#6F6E69]">
                  <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-[#9B9A97]" />
                  <span>
                    Mostrando entrada para{' '}
                    <strong className="font-semibold text-[#1A1A1A]">{entry.resolvedWord}</strong>{' '}
                    (desde «{entry.redirectedFrom}»)
                  </span>
                </div>
              )}

              {/* Word Title + Save to Notebook Action */}
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="doc-h2 text-[34px] break-words">{entry.resolvedWord}</h2>
                </div>

                {lemmas.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {lemmas.map(lemma => (
                      <button key={lemma} type="button" onClick={() => navigateInternal(lemma)}
                        className="btn-primary inline-flex items-center gap-1.5 px-3 py-2 text-sm cursor-pointer">
                        <CornerDownRight className="h-4 w-4" />
                        Ir al lema «{lemma}»
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveToNotebook()}
                    className={`inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-[12.5px] font-medium transition cursor-pointer disabled:opacity-60 ${
                      isSaved
                        ? 'bg-[#EDF3EC] text-[#2B6338] border-[#CFE1D1] hover:bg-[#E2EDE0]'
                        : 'bg-[#FFFFFF] text-[#37352F] border-[#E3E2DF] hover:bg-[#F7F6F3] hover:border-[#D3D1CB]'
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Guardada en Mi cuaderno</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>Guardar en Mi cuaderno</span>
                      </>
                    )}
                  </button>

                  <a
                    href={entry.wikiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 text-[12.5px]"
                  >
                    <span>Ver fuente</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              {/* Notion Underline Tabs: Resumen | Artículo PT completo */}
              <div
                className="flex items-center gap-5 border-b border-[#E9E9E7]"
                role="tablist"
                aria-label="Vistas de la entrada de Wiktionary"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'summary'}
                  onClick={() => {
                    stopCommonsAudio();
                    setActiveTab('summary');
                  }}
                  className={`pb-2 text-[13.5px] font-medium border-b-2 -mb-px transition cursor-pointer ${
                    activeTab === 'summary'
                      ? 'border-[#1A1A1A] text-[#1A1A1A]'
                      : 'border-transparent text-[#6F6E69] hover:text-[#1A1A1A]'
                  }`}
                >
                  Resumen
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'full'}
                  onClick={() => {
                    stopCommonsAudio();
                    setActiveTab('full');
                  }}
                  className={`pb-2 text-[13.5px] font-medium border-b-2 -mb-px transition cursor-pointer ${
                    activeTab === 'full'
                      ? 'border-[#1A1A1A] text-[#1A1A1A]'
                      : 'border-transparent text-[#6F6E69] hover:text-[#1A1A1A]'
                  }`}
                >
                  Artículo PT completo
                </button>
              </div>

              {/* TAB 1: RESUMEN */}
              {activeTab === 'summary' && (
                <div className="space-y-5">
                  {/* Pronunciation (Portugal First) */}
                  {(hasPtPronunciation || hasBrPronunciation) && (
                    <section className="space-y-2.5" aria-label="Pronunciación">
                      <div className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[#9B9A97]">
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Pronunciación</span>
                      </div>

                      {/* Portugal / General IPA */}
                      {ptIpas.length > 0 && (
                        <div className="rounded-[6px] border border-[#E9E9E7] bg-[#F7F6F3] px-3 py-2.5 space-y-1.5">
                          {ptIpas.map((item, idx) => (
                            <div
                              key={`${item.ipa}-${idx}`}
                              className="flex flex-wrap items-baseline justify-between gap-2"
                            >
                              <span className="text-[12px] font-medium text-[#1D5A8A]">
                                {item.variety === 'pt-pt' ? item.label : 'Portugués'}
                              </span>
                              <span className="text-[15px] text-[#1A1A1A]">
                                {item.ipa}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Portugal / General Wikimedia Commons Audios */}
                      {ptAudios.length > 0 && (
                        <div className="space-y-1.5">{ptAudios.map(renderAudioRow)}</div>
                      )}

                      {/* Brazil Pronunciation (Secondary / Collapsible when PT-PT exists) */}
                      {hasBrPronunciation && (
                        <div className="pt-0.5">
                          {hasPtPronunciation ? (
                            <div className="rounded-[6px] border border-[#E9E9E7] bg-[#FFFFFF]">
                              <button
                                type="button"
                                aria-expanded={showBrPronunciation}
                                onClick={() => setShowBrPronunciation((v) => !v)}
                                className="w-full flex items-center justify-between px-3 py-2 text-[12.5px] font-medium text-[#6F6E69] hover:text-[#1A1A1A] hover:bg-[#F7F6F3] rounded-[6px] transition cursor-pointer"
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  {showBrPronunciation ? (
                                    <ChevronDown className="h-3.5 w-3.5" />
                                  ) : (
                                    <ChevronRight className="h-3.5 w-3.5" />
                                  )}
                                  <span>Variante de Brasil (comparación)</span>
                                </span>
                                <span className="text-[11px] text-[#9B9A97]">
                                  {brIpas.length > 0 ? brIpas[0].ipa : `${brAudios.length} audio`}
                                </span>
                              </button>

                              {showBrPronunciation && (
                                <div className="px-3 pb-3 pt-1.5 space-y-2 border-t border-[#E9E9E7]">
                                  {brIpas.length > 0 && (
                                    <div className="space-y-1">
                                      {brIpas.map((item, idx) => (
                                        <div
                                          key={`${item.ipa}-${idx}`}
                                          className="flex flex-wrap items-baseline justify-between gap-2"
                                        >
                                          <span className="text-[12px] text-[#2B6338]">
                                            {item.label}
                                          </span>
                                          <span className="text-[13px] text-[#37352F]">
                                            {item.ipa}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  {brAudios.length > 0 && (
                                    <div className="space-y-1.5">{brAudios.map(renderAudioRow)}</div>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {brIpas.length > 0 && (
                                <div className="rounded-[6px] border border-[#E9E9E7] bg-[#F7F6F3] px-3 py-2 space-y-1">
                                  {brIpas.map((item, idx) => (
                                    <div
                                      key={`${item.ipa}-${idx}`}
                                      className="flex flex-wrap items-baseline justify-between gap-2"
                                    >
                                      <span className="text-[12px] text-[#2B6338]">{item.label}</span>
                                      <span className="text-[13px] text-[#1A1A1A]">
                                        {item.ipa}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {brAudios.length > 0 && (
                                <div className="space-y-1.5">{brAudios.map(renderAudioRow)}</div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </section>
                  )}

                  {/* Parts of Speech & Definitions */}
                  {entry.entries.length > 0 ? (
                    <div className="space-y-5">
                      {entry.entries.map((pos, posIdx) => (
                        <section
                          key={`${pos.partOfSpeech}-${posIdx}`}
                          className="space-y-2 pt-1 border-t border-[#E9E9E7] first:border-t-0 first:pt-0"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#6F6E69]">
                              {pos.partOfSpeechEs}
                              <span className="ml-1.5 font-normal normal-case text-[#9B9A97]">
                                · {pos.partOfSpeech}
                              </span>
                            </h3>
                            {pos.etymologyLabel && pos.etymologyLabel !== 'Etymology' && (
                              <span className="text-[11px] text-[#9B9A97]">
                                {pos.etymologyLabel}
                              </span>
                            )}
                          </div>

                          {pos.headword && (
                            <p className="text-[13px] text-[#6F6E69] font-medium">{pos.headword}</p>
                          )}

                          <ol className="list-decimal pl-5 space-y-2.5 marker:text-[#9B9A97] marker:text-[12.5px]">
                            {pos.definitions.map((def, defIdx) => renderDefinition(def, defIdx))}
                          </ol>

                          {pos.usageNotes.length > 0 && (
                            <div className="callout-block px-3 py-2 text-[12.5px] text-[#6F6E69] space-y-1">
                              <p className="font-semibold text-[#37352F]">Nota de uso</p>
                              {pos.usageNotes.map((note, noteIdx) => (
                                <p key={noteIdx} className="leading-relaxed">
                                  {note}
                                </p>
                              ))}
                            </div>
                          )}
                        </section>
                      ))}
                    </div>
                  ) : (
                    <div className="callout-block p-3 text-[13px] text-[#6F6E69]">
                      No pudimos resumir definiciones estructuradas para esta entrada. Consulta la
                      pestaña{' '}
                      <button
                        type="button"
                        onClick={() => setActiveTab('full')}
                        className="text-[#2383E2] font-medium hover:underline cursor-pointer"
                      >
                        Artículo PT completo
                      </button>
                      .
                    </div>
                  )}

                  {/* Collapsible Notion Toggles: Etymology & Related/Derived Terms */}
                  {(entry.etymologies.length > 0 || entry.relatedGroups.length > 0) && (
                    <div className="space-y-2 pt-2 border-t border-[#E9E9E7]">
                      {entry.etymologies.length > 0 && (
                        <div className="rounded-[6px] border border-[#E9E9E7] bg-[#FFFFFF]">
                          <button
                            type="button"
                            aria-expanded={showEtymology}
                            onClick={() => setShowEtymology((v) => !v)}
                            className="w-full flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium text-[#37352F] hover:bg-[#F7F6F3] rounded-[6px] transition cursor-pointer"
                          >
                            {showEtymology ? (
                              <ChevronDown className="h-3.5 w-3.5 text-[#9B9A97]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#9B9A97]" />
                            )}
                            <span>Etimología</span>
                          </button>
                          {showEtymology && (
                            <div className="px-3.5 pb-3 pt-1.5 border-t border-[#E9E9E7] space-y-2 text-[13px] text-[#6F6E69] leading-relaxed">
                              {entry.etymologies.map((etym, idx) => (
                                <p key={idx}>{etym}</p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {entry.relatedGroups.length > 0 && (
                        <div className="rounded-[6px] border border-[#E9E9E7] bg-[#FFFFFF]">
                          <button
                            type="button"
                            aria-expanded={showRelated}
                            onClick={() => setShowRelated((v) => !v)}
                            className="w-full flex items-center gap-1.5 px-3 py-2 text-[13px] font-medium text-[#37352F] hover:bg-[#F7F6F3] rounded-[6px] transition cursor-pointer"
                          >
                            {showRelated ? (
                              <ChevronDown className="h-3.5 w-3.5 text-[#9B9A97]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#9B9A97]" />
                            )}
                            <span>Términos derivados y relacionados</span>
                          </button>
                          {showRelated && (
                            <div className="px-3.5 pb-3 pt-2 border-t border-[#E9E9E7] space-y-3">
                              {entry.relatedGroups.map((group) => (
                                <div key={group.group} className="space-y-1.5">
                                  <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#9B9A97]">
                                    {group.groupEs}
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {group.terms.map((term, tIdx) =>
                                      term.wikiTarget ? (
                                        <button
                                          key={`${term.text}-${tIdx}`}
                                          type="button"
                                          onClick={() => navigateInternal(term.wikiTarget!)}
                                          className="rounded-[5px] border border-[#E9E9E7] bg-[#F7F6F3] px-2 py-0.5 text-[12.5px] text-[#2383E2] hover:bg-[#EFEFED] hover:underline cursor-pointer"
                                        >
                                          {term.text}
                                        </button>
                                      ) : (
                                        <span
                                          key={`${term.text}-${tIdx}`}
                                          className="rounded-[5px] border border-[#E9E9E7] bg-[#F7F6F3] px-2 py-0.5 text-[12.5px] text-[#37352F]"
                                        >
                                          {term.text}
                                        </span>
                                      )
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: ARTÍCULO PT COMPLETO (Sanitized, Notion-styled HTML including conjugation tables) */}
              {activeTab === 'full' && (
                <div
                  ref={fullHtmlContainerRef}
                  onClick={handleFullHtmlClick}
                  onPlayCapture={handleFullHtmlPlayCapture}
                  className={[
                    'text-[13.5px] leading-[1.6] text-[#37352F] space-y-3 break-words',
                    '[&_h3]:font-serif [&_h4]:font-serif [&_h5]:font-serif [&_h3]:text-[19px] [&_h3]:font-semibold [&_h3]:text-[#1A1A1A] [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3]:pt-3 [&_h3]:border-t [&_h3]:border-[#E9E9E7]',
                    '[&_h4]:text-[13.5px] [&_h4]:font-semibold [&_h4]:text-[#1A1A1A] [&_h4]:mt-3 [&_h4]:mb-1',
                    '[&_h5]:text-[12.5px] [&_h5]:font-semibold [&_h5]:text-[#6F6E69] [&_h5]:mt-2.5 [&_h5]:mb-1',
                    '[&_p]:my-1.5',
                    '[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1.5',
                    '[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1',
                    '[&_dl]:pl-3 [&_dl]:border-l-2 [&_dl]:border-[#E9E9E7] [&_dl]:my-1.5 [&_dl]:text-[#6F6E69]',
                    '[&_a]:text-[#2383E2] [&_a:hover]:underline [&_a]:underline-offset-2 [&_a]:cursor-pointer',
                    '[&_[data-wikt-redlink]]:text-[#9B9A97]',
                    '[&_audio]:w-full [&_audio]:h-8 [&_audio]:my-1',
                    '[&_[data-wikt-collapsible]]:rounded-[6px] [&_[data-wikt-collapsible]]:border [&_[data-wikt-collapsible]]:border-[#E9E9E7] [&_[data-wikt-collapsible]]:bg-[#FFFFFF] [&_[data-wikt-collapsible]]:my-2.5',
                    '[&_[data-wikt-collapsible]>summary]:cursor-pointer [&_[data-wikt-collapsible]>summary]:px-3 [&_[data-wikt-collapsible]>summary]:py-2 [&_[data-wikt-collapsible]>summary]:text-[12.5px] [&_[data-wikt-collapsible]>summary]:font-medium [&_[data-wikt-collapsible]>summary]:text-[#1A1A1A] [&_[data-wikt-collapsible]>summary]:bg-[#F7F6F3] [&_[data-wikt-collapsible]>summary]:rounded-[6px]',
                    '[&_[data-wikt-table-scroll]]:overflow-x-auto [&_[data-wikt-table-scroll]]:my-2',
                    '[&_table]:w-full [&_table]:border-collapse [&_table]:text-[12px] [&_table]:bg-[#FFFFFF]',
                    '[&_th]:border [&_th]:border-[#E9E9E7] [&_th]:bg-[#F7F6F3] [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:font-medium [&_th]:text-[#1A1A1A]',
                    '[&_td]:border [&_td]:border-[#E9E9E7] [&_td]:px-2 [&_td]:py-1 [&_td]:align-top',
                    '[&_i]:italic [&_b]:font-semibold [&_strong]:font-semibold [&_strong]:text-[#1A1A1A]',
                  ].join(' ')}
                  dangerouslySetInnerHTML={{ __html: entry.sanitizedFullHtml }}
                />
              )}
            </div>
          )}
        </div>

        {/* Subtle Attribution Footer */}
        <div className="shrink-0 border-t border-[#E9E9E7] bg-[#F7F6F3] px-4 py-2 flex items-center justify-between text-[11px] text-[#9B9A97]">
          <span>Fuente: English Wiktionary (CC BY-SA 4.0)</span>
          <span>Esc para cerrar</span>
        </div>
      </aside>
    </div>
  );
};
