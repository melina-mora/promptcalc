/** Ilustración original: bloques de texto con carita, que representan tokens. */
export function TokenBuddies() {
  return (
    <svg
      className="buddies"
      viewBox="0 0 320 120"
      aria-hidden="true"
      focusable="false"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g className="buddy buddy-1">
        <rect x="8" y="34" width="68" height="62" rx="18" fill="var(--c-yellow)" />
        <circle cx="30" cy="58" r="5" fill="var(--c-ink)" />
        <circle cx="54" cy="58" r="5" fill="var(--c-ink)" />
        <path d="M30 74q12 11 24 0" stroke="var(--c-ink)" strokeWidth="4" fill="none" strokeLinecap="round" />
      </g>
      <g className="buddy buddy-2">
        <rect x="90" y="18" width="68" height="78" rx="18" fill="var(--c-teal)" />
        <circle cx="112" cy="46" r="5" fill="var(--c-ink)" />
        <circle cx="136" cy="46" r="5" fill="var(--c-ink)" />
        <ellipse cx="124" cy="68" rx="8" ry="6" fill="var(--c-ink)" />
      </g>
      <g className="buddy buddy-3">
        <rect x="172" y="40" width="56" height="56" rx="16" fill="var(--c-coral)" />
        <circle cx="190" cy="62" r="4.5" fill="var(--c-ink)" />
        <circle cx="210" cy="62" r="4.5" fill="var(--c-ink)" />
        <path d="M190 76q10 8 20 0" stroke="var(--c-ink)" strokeWidth="4" fill="none" strokeLinecap="round" />
      </g>
      <g className="buddy buddy-4">
        <rect x="242" y="26" width="70" height="70" rx="20" fill="var(--c-violet)" />
        <path d="M262 52l8 4-8 4M286 52l-8 4 8 4" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M262 76q15 12 30 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
      </g>
      <rect x="0" y="102" width="320" height="6" rx="3" fill="var(--c-line)" />
    </svg>
  )
}
