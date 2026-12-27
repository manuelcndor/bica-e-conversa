// Four painted corners around a rosette, like the glazed tiles on Lisbon façades.
export function Azulejo({
  size = 32,
  tone = 'azul',
}: {
  size?: number;
  tone?: 'azul' | 'terracota' | 'completed';
}) {
  const strokeClass =
    tone === 'terracota'
      ? 'text-[#C4532D]'
      : tone === 'completed'
      ? 'text-[#26613E]'
      : 'text-azul';
  const centerFill =
    tone === 'terracota' ? '#F6C13B' : tone === 'completed' ? '#E5A317' : '#F4B91A';
  const bgFill =
    tone === 'completed' ? '#F0F7F2' : '#FFFDF8';

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`shrink-0 drop-shadow-[0_1px_1px_rgba(19,70,143,0.16)] ${strokeClass}`}
    >
      <rect x="1" y="1" width="46" height="46" rx="5" fill={bgFill} stroke="currentColor" strokeWidth="2" />
      <rect x="4" y="4" width="40" height="40" rx="2.5" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.9" />
      {[0, 90, 180, 270].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 24 24)`} fill="currentColor">
          <path d="M3 3h13C9 5 5 9 3 16zM24 20C17 13 19 9 24 3c5 6 7 10 0 17Z" />
          <path d="M20 20Q10 20 9 9Q20 10 20 20Z" />
          <circle cx="15" cy="6" r="1.5" />
          <circle cx="6" cy="15" r="1.5" />
        </g>
      ))}
      <circle cx="24" cy="24" r="4.5" fill={centerFill} stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
