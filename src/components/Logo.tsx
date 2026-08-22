/**
 * The mark is the mechanic: a mastered node, the one you're on, and one still
 * locked — the three states the whole product runs on.
 */
export function Logo({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M10.5 21.5 L16 11.5 M16.5 12 L22 18.5"
        stroke="currentColor"
        strokeOpacity="0.3"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* mastered */}
      <circle cx="10" cy="22" r="4" fill="#34d399" />
      {/* where you are */}
      <circle cx="16.5" cy="11" r="3.2" fill="currentColor" fillOpacity="0.85" />
      {/* still locked */}
      <circle
        cx="22.5"
        cy="19"
        r="3"
        stroke="currentColor"
        strokeOpacity="0.4"
        strokeWidth="1.5"
        strokeDasharray="2.2 2.4"
      />
    </svg>
  )
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <Logo size={24} />
      <span className="text-sm font-semibold tracking-[0.22em]">UNLOCK</span>
    </span>
  )
}
