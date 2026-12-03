export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--accent)" />
      <path
        d="M16 7L23 23H19.2L16 15.4L12.8 23H9L16 7Z"
        fill="var(--gold)"
      />
    </svg>
  );
}
