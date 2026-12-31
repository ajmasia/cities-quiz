import type { Country } from "../data/countries";
import { exceptions } from "../data/exceptions";
import { population, POPULATION_YEAR } from "../data/population";
import type { Language } from "../i18n/language";
import type { Messages } from "../i18n/messages";

interface Props {
  text: Messages;
  language: Language;
  country: Country;
  onClose: () => void;
}

/** What there is to learn about a country. */
export function CountryCard({ text, language, country, onClose }: Props) {
  const { code, name, capital, continent } = country;
  const note = exceptions[code]?.note[language];

  const facts = [
    [text.capital, capital.name[language]],
    [text.continent, text.areas[continent]],
    [text.population(POPULATION_YEAR), population[code]!.toLocaleString(language)],
  ] as const;

  return (
    <section className="panel country-card" aria-labelledby="country-name">
      {/* With its own key, the flag of the last country never stays beside the name of the next. */}
      <img
        key={code}
        src={`${import.meta.env.BASE_URL}flags/${code.toLowerCase()}.svg`}
        alt={text.flag(name[language])}
      />
      <h2 id="country-name">{name[language]}</h2>
      <button type="button" className="icon-button" aria-label={text.close} onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 6 12 12m0-12L6 18" />
        </svg>
      </button>
      <dl>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {note && <p>{note}</p>}
    </section>
  );
}
