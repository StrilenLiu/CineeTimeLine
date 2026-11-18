export default function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-label="CineeTimeline" className="logo-svg">
      <defs>
        <linearGradient id="cinee-lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2f6f5e" />
          <stop offset="1" stopColor="#8ecae6" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="7" fill="url(#cinee-lg)" />
      <rect x="6" y="8" width="12" height="4.5" rx="2.25" fill="#fff" opacity="0.95" />
      <rect x="10" y="14.5" width="15" height="4.5" rx="2.25" fill="#fff" opacity="0.75" />
      <rect x="6" y="21" width="9" height="4.5" rx="2.25" fill="#fff" opacity="0.55" />
      <line x1="23.5" y1="5.5" x2="23.5" y2="26.5" stroke="#ff5a5f" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="23.5" cy="5.5" r="1.9" fill="#ff5a5f" />
    </svg>
  );
}