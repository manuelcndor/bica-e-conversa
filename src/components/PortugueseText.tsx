import React, { createContext, useContext } from 'react';

type WordClickHandler = (word: string) => void;

const PortugueseWordContext = createContext<WordClickHandler | null>(null);

export interface WiktionaryLookupProviderProps {
  onWordClick: WordClickHandler;
  children: React.ReactNode;
}

/**
 * Optional context provider so views can render <PortugueseText text="..." />
 * anywhere without prop-drilling onWordClick through every component.
 */
export const WiktionaryLookupProvider: React.FC<WiktionaryLookupProviderProps> = ({
  onWordClick,
  children,
}) => {
  return (
    <PortugueseWordContext.Provider value={onWordClick}>
      {children}
    </PortugueseWordContext.Provider>
  );
};

export function useWiktionaryLookup(): WordClickHandler | null {
  return useContext(PortugueseWordContext);
}

/**
 * Trivial grammatical glue words skipped from Wiktionary click affordance
 * so learners only see interactive underlines on meaningful Portuguese words.
 */
const TRIVIAL_STOP_WORDS = new Set([
  'a',
  'o',
  'e',
  'as',
  'os',
  'de',
  'do',
  'da',
  'dos',
  'das',
  'em',
  'no',
  'na',
  'nos',
  'nas',
  'num',
  'numa',
  'um',
  'uma',
  'uns',
  'umas',
  'se',
  'que',
  'com',
  'por',
  'para',
  'ao',
  'aos',
  'à',
  'às',
  'ou',
  'é',
  'me',
  'te',
  'lhe',
  'lhes',
]);

/**
 * High-value short PT-PT words explicitly preserved as clickable.
 */
const KEPT_SHORT_WORDS = new Set([
  'pá',
  'pois',
  'cá',
  'lá',
  'já',
  'só',
  'há',
  'tá',
  'vá',
  'ora',
  'nem',
  'mas',
  'até',
  'quê',
  'pão',
  'pôr',
  'ria',
  'mão',
  'dão',
  'têm',
  'são',
  'fui',
  'foi',
  'deu',
  'diz',
  'faz',
  'sei',
  'sou',
  'tu',
  'vos',
  'convosco',
  'oi',
  'olá',
  'bem',
  'bom',
  'boa',
  'não',
  'sim',
  'dia',
  'sol',
  'sal',
  'luz',
  'fim',
  'mil',
  'dar',
  'ver',
  'ir',
  'is',
  'sr',
  'sra',
  'dr',
  'dra',
  'bica',
  'fixe',
  'ainda',
  'logo',
]);

const SKIPPED_META_TOKENS = new Set(['pt-pt', 'pt-br', 'pt', 'br', 'es', 'ipa']);

/**
 * Returns true if a tokenized Portuguese word should be interactive for Wiktionary lookup.
 */
export function isLookupablePortugueseWord(rawToken: string): boolean {
  const lower = rawToken.trim().toLowerCase();
  if (!lower) return false;
  if (SKIPPED_META_TOKENS.has(lower)) return false;
  if (KEPT_SHORT_WORDS.has(lower)) return true;
  if (lower.length < 2) return false;
  if (TRIVIAL_STOP_WORDS.has(lower)) return false;
  // Ignore tokens without at least one alphabetic letter
  if (!/[a-zà-öø-ÿ]/i.test(lower)) return false;
  return true;
}

const PORTUGUESE_TOKEN_REGEX = /([A-Za-zÀ-ÖØ-öø-ÿ]+(?:[-'’][A-Za-zÀ-ÖØ-öø-ÿ]+)*)/g;

export interface PortugueseTextProps {
  text: string;
  onWordClick?: WordClickHandler;
  className?: string;
  disabled?: boolean;
}

/**
 * Renders Portuguese text preserving all spaces and punctuation, making meaningful
 * Portuguese words clickable (using <span role="button"> for safe nesting inside
 * interactive containers) to open the embedded Wiktionary Side-Peek drawer.
 */
export const PortugueseText: React.FC<PortugueseTextProps> = ({
  text,
  onWordClick,
  className,
  disabled = false,
}) => {
  const contextHandler = useWiktionaryLookup();
  const handleLookup = onWordClick ?? contextHandler;

  if (!text) return null;

  if (disabled || !handleLookup) {
    return className ? <span className={className}>{text}</span> : <>{text}</>;
  }

  const parts = text.split(PORTUGUESE_TOKEN_REGEX);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (!part) return null;

        // Odd indices from capturing-group split are matched word tokens
        const isWordToken = idx % 2 === 1;
        if (!isWordToken || !isLookupablePortugueseWord(part)) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }

        const triggerLookup = (e: React.MouseEvent | React.KeyboardEvent) => {
          e.stopPropagation();
          handleLookup(part);
        };

        return (
          <span
            key={idx}
            role="button"
            tabIndex={0}
            title={`Consultar "${part}" en Wiktionary (PT)`}
            onClick={triggerLookup}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                triggerLookup(e);
              }
            }}
            className="cursor-pointer rounded-[4px] px-[1px] -mx-[1px] transition-colors underline decoration-dotted decoration-1 decoration-[#13468F]/22 underline-offset-[0.18em] hover:decoration-[#C4532D] hover:bg-[#FEF4D4]/85 hover:text-[#0D336A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#13468F]"
          >
            {part}
          </span>
        );
      })}
    </span>
  );
};
