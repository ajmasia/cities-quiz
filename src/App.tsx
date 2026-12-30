import { useEffect, useState } from "react";

import { languageFor } from "./i18n/language";
import { LanguagePicker } from "./i18n/LanguagePicker";
import { messages } from "./i18n/messages";
import logo from "./logo.svg";
import { EuropeMap } from "./map/EuropeMap";

export function App() {
  const [language, setLanguage] = useState(() => languageFor(navigator.language));
  const text = messages[language];

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <main className="start">
      <header>
        <div className="brand">
          <img src={logo} alt="" />
          <h1>Cities Quiz</h1>
        </div>
        <p>{text.tagline}</p>
        <LanguagePicker label={text.language} language={language} onChange={setLanguage} />
      </header>
      <EuropeMap text={text} />
      <footer>
        {text.borders} <a href="https://www.naturalearthdata.com/">Natural Earth</a>
      </footer>
    </main>
  );
}
