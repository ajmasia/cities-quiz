import { useMemo, useState, type KeyboardEvent, type Ref } from "react";

import { countriesOf, type Area, type Country } from "../data/countries";
import { scrollBar } from "../fx/scrollBar";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";
import { inOrder, search } from "./search";

interface Props {
  ref: Ref<HTMLDialogElement>;
  text: Messages;
  language: Language;
  area: Area;
  onChoose: (country: Country) => void;
}

/** The arrows go through the search and the countries, as the tabulator does. */
function moveFocus(event: KeyboardEvent<HTMLDialogElement>) {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];

  if (!step) return;

  const stops = [...event.currentTarget.querySelectorAll<HTMLElement>("input, li button")];
  const next = stops[stops.indexOf(document.activeElement as HTMLElement) + step];

  event.preventDefault();
  next?.focus();
}

/** The countries of an area, to find one by its name or its capital. */
export function CountryList({ ref, text, language, area, onChoose }: Props) {
  const [query, setQuery] = useState("");
  const all = useMemo(() => inOrder(countriesOf(area), language), [area, language]);
  const found = search(all, query, language);

  function choose(event: { currentTarget: HTMLElement }, country: Country) {
    // It gives the focus back to the button that opened it.
    event.currentTarget.closest("dialog")?.close();
    onChoose(country);
  }

  return (
    <dialog
      ref={ref}
      className="card country-list"
      aria-label={text.findCountry}
      onKeyDown={moveFocus}
      onClose={() => setQuery("")}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();

          if (query.trim() && found[0]) choose(event, found[0]);
        }}
      >
        <input
          type="search"
          aria-label={text.findCountry}
          placeholder={text.findCountry}
          autoComplete="off"
          enterKeyHint="go"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button
          type="button"
          className="icon-button"
          aria-label={text.close}
          onClick={(event) => event.currentTarget.closest("dialog")?.close()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12m0-12L6 18" />
          </svg>
        </button>
      </form>
      <output>{found.length === 0 && text.noCountry}</output>
      <ul ref={scrollBar} className="scroller">
        {found.map((country) => (
          <li key={country.code}>
            <button type="button" onClick={(event) => choose(event, country)}>
              <span>{country.name[language]}</span>
              <span>{country.capital.name[language]}</span>
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
