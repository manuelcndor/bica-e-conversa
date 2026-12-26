// Four painted corners around a rosette, like the tiles on Lisbon façades.
export function Azulejo({ size = 32 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" className="shrink-0 text-azul">
      <rect x="1" y="1" width="46" height="46" rx="2" fill="white" stroke="currentColor" strokeWidth="2" />
      {[0, 90, 180, 270].map(angle => (
        <g key={angle} transform={`rotate(${angle} 24 24)`} fill="currentColor">
          <path d="M3 3h13C9 5 5 9 3 16zM24 20C17 13 19 9 24 3c5 6 7 10 0 17Z" />
          <path d="M20 20Q10 20 9 9Q20 10 20 20Z" />
          <circle cx="15" cy="6" r="1.5" />
          <circle cx="6" cy="15" r="1.5" />
        </g>
      ))}
      <circle cx="24" cy="24" r="4" fill="#ffbf12" />
    </svg>
  );
}
