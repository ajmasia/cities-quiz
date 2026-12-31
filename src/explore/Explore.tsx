import { useEffect, useRef, type ReactNode } from "react";

import type { Area, Country } from "../data/countries";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import { CountryCard } from "./CountryCard";
import { CountryList } from "./CountryList";

interface Props {
  text: Messages;
  language: Language;
  area: Area;
  chosen: Country | undefined;
  onChoose: (country: Country | undefined) => void;
  onLeave: () => void;
  /** What goes beside the button to leave. */
  children: ReactNode;
}

/** What floats over the map while the player looks around it. */
export function Explore({ text, language, area, chosen, onChoose, onLeave, children }: Props) {
  const finder = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDialogElement>(null);

  // With the keyboard, everything goes through the list.
  useEffect(() => finder.current?.focus(), []);

  function openList() {
    list.current?.showModal();
    list.current?.querySelector("ul")?.scrollTo(0, 0);

    // On a phone, its keyboard would cover the list before the player has asked to write.
    const isTouch = matchMedia("(pointer: coarse)").matches;

    list.current?.querySelector<HTMLElement>(isTouch ? "form button" : "input")?.focus();
  }

  return (
    <>
      <header className="question explore-bar">
        <h1>{text.exploring(text.areas[area])}</h1>
        <button ref={finder} type="button" className="finder" onClick={openList}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm5-1.5L21 21" />
          </svg>
          {text.findCountry}
        </button>
        <div>
          {children}
          <button type="button" className="icon-button" aria-label={text.leave} onClick={onLeave}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12m0-12L6 18" />
            </svg>
          </button>
        </div>
      </header>
      {/* It is always here, so that a screen reader says each card that comes, and all of it. */}
      <div aria-live="polite" aria-atomic="true">
        {chosen && (
          <CountryCard
            text={text}
            language={language}
            country={chosen}
            onClose={() => {
              onChoose(undefined);
              finder.current?.focus();
            }}
          />
        )}
      </div>
      <CountryList ref={list} text={text} language={language} area={area} onChoose={onChoose} />
    </>
  );
}
