/**
 * Splits a line into words that can rise from behind a mask.
 * A parent timeline animates `.masked-word`; their hidden starting position is set in globals.css.
 */
export function MaskedWords({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`block ${className}`}>
      {text.split(" ").map((word, index) => (
        <span key={index}>
          {index > 0 && " "}
          <span className="word-mask">
            <span className="masked-word inline-block">{word}</span>
          </span>
        </span>
      ))}
    </span>
  );
}
