const COLORS = ["var(--line)", "#C9864F", "#A9B2BD", "#E6B94D"];
const NAMES = ["No medal", "Bronze", "Silver", "Gold"];

/** A round medal with a ribbon. 0 is an empty outline. */
export function MedalIcon({ medal, size = 22 }: { medal: number; size?: number }) {
  const color = COLORS[medal] ?? COLORS[0];
  return (
    <svg viewBox="0 0 24 28" width={size} height={(size * 28) / 24} role="img" aria-label={NAMES[medal] ?? NAMES[0]} className="td-medal">
      <path d="M7 1h4l2 9H9zM13 1h4l-2 9h-4z" fill={medal ? color : "none"} stroke={color} strokeWidth="1.2" opacity="0.75" />
      <circle cx="12" cy="18" r="8" fill={medal ? color : "none"} stroke={color} strokeWidth="2" />
      {medal > 0 && <path d="m12 13.5 1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z" fill="#fff" opacity="0.85" />}
    </svg>
  );
}
