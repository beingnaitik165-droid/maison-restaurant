type WordmarkProps = {
  className?: string;
};

/**
 * MAISON wordmark: letterspaced display serif caps with a hairline rule.
 * Uses currentColor, so it takes the colour of the surface it sits on.
 * textLength fixes the drawn width, so the letter spacing is exact.
 */
export function Wordmark({ className }: WordmarkProps) {
  return (
    <svg
      role="img"
      aria-label="MAISON"
      viewBox="0 0 200 56"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      fill="currentColor"
    >
      <title>MAISON</title>
      <text
        x="0"
        y="38"
        textLength="200"
        lengthAdjust="spacing"
        style={{ fontFamily: "var(--font-display), serif", fontWeight: 400, fontSize: "40px" }}
      >
        MAISON
      </text>
      <line x1="0" y1="50" x2="200" y2="50" stroke="currentColor" strokeWidth="0.75" opacity="0.45" />
    </svg>
  );
}
