import { useEffect, useState } from 'react';
import type { SavedPhraseDoc } from '../data/types';

const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

export function CopyPhrasebook({ phrases }: { phrases: SavedPhraseDoc[] }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  useEffect(() => {
    setStatus('idle');
  }, [phrases]);

  // Plain text is also a Markdown list. Never include private notes or document metadata.
  const text = phrases.map(p => `- ${clean(p.ptPt)} — ${clean(p.esMeaning)}`).join('\n');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" className="btn-secondary px-3 py-1.5 text-sm cursor-pointer" onClick={copy}>
        Copiar chuleta para llevar al móvil ({phrases.length})
      </button>
      <p role="status" className="text-xs text-[#6F6E69] empty:hidden">
        {status === 'copied' && 'Chuleta copiada.'}
        {status === 'manual' && 'Selecciona y copia el texto manualmente.'}
      </p>
      {status === 'manual' && (
        <textarea className="w-full rounded-[6px] border border-[#E9E9E7] p-2 text-sm"
          aria-label="Chuleta" readOnly rows={5} value={text} onFocus={event => event.target.select()} />
      )}
    </div>
  );
}
