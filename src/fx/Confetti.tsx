import { isMotionReduced } from "./motion";

const COLORS = ["#ff5a36", "#7fe3ee", "#ffd166", "#ffffff", "#2ec4b6"];

/** Paper that falls once, when the player wins. */
export function Confetti() {
  if (isMotionReduced()) return null;

  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 90 }, (_, index) => (
        <i
          key={index}
          style={{
            left: `${(index * 37) % 100}%`,
            background: COLORS[index % COLORS.length],
            animationDelay: `${(index % 15) * 0.09}s`,
            animationDuration: `${2.4 + (index % 7) * 0.3}s`,
          }}
        />
      ))}
    </div>
  );
}
