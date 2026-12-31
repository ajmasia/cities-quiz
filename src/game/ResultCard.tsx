import { useEffect, useRef } from "react";

import type { Country } from "../data/countries";
import { scrollBar } from "../fx/scrollBar";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";

interface Props {
  text: Messages;
  language: Language;
  title: string;
  right: number;
  total: number;
  /** The kilometres left, in a game that has them. */
  left?: number | undefined;
  /** The capitals to review, and how far the pin was when there was one. */
  missed: readonly { country: Country; distance?: number }[];
  onPlayAgain: () => void;
}

export function ResultCard({
  text,
  language,
  title,
  right,
  total,
  left,
  missed,
  onPlayAgain,
}: Props) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus(), []);

  return (
    <section className="card result-card">
      <h2 ref={heading} tabIndex={-1}>
        {title}
      </h2>
      <p>{text.score(right, total)}</p>
      {left !== undefined && <p>{text.left(left.toLocaleString(language))}</p>}
      {missed.length > 0 && (
        <>
          <h3 id="missed">{text.missed}</h3>
          {/* It scrolls, and not every browser lets the keyboard reach it by itself. */}
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
          <ul ref={scrollBar} className="scroller" tabIndex={0} aria-labelledby="missed">
            {missed.map(({ country, distance }) => (
              <li key={country.code}>
                <span>
                  {country.capital.name[language]}, {country.name[language]}
                </span>
                {distance !== undefined && <span>{distance.toLocaleString(language)} km</span>}
              </li>
            ))}
          </ul>
        </>
      )}
      <button type="button" className="action" onClick={onPlayAgain}>
        {text.playAgain}
      </button>
    </section>
  );
}
