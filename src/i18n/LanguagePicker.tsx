import { languages, type Language } from "./language";
import { languageNames } from "./messages";

interface Props {
  label: string;
  language: Language;
  onChange: (language: Language) => void;
}

export function LanguagePicker({ label, language, onChange }: Props) {
  return (
    <fieldset className="languages" aria-label={label}>
      {languages.map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-pressed={option === language}
          onClick={() => onChange(option)}
        >
          {languageNames[option]}
        </button>
      ))}
    </fieldset>
  );
}
