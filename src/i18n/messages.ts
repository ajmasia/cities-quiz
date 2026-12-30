import type { Language, Translated } from "./language";

export const languageNames: Translated = { en: "English", es: "Español" };

const en = {
  tagline: "Learn the capitals of the world by placing them on a map.",
  language: "Language",
  map: "Map of Europe. Move it with the arrow keys and zoom with plus and minus.",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  borders: "Borders:",
  noWebgl:
    "This browser cannot draw the map, because it needs WebGL 2. Update the browser, turn on its graphics acceleration or try another one.",
  mapFailed: "The map could not be loaded. Check your connection and reload the page.",
};

export type Messages = typeof en;

export const messages: Record<Language, Messages> = {
  en,
  es: {
    tagline: "Aprende las capitales del mundo situándolas en un mapa.",
    language: "Idioma",
    map: "Mapa de Europa. Muévelo con las flechas y cambia el zoom con más y menos.",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    borders: "Fronteras:",
    noWebgl:
      "Este navegador no puede dibujar el mapa, porque necesita WebGL 2. Actualiza el navegador, activa su aceleración gráfica o prueba con otro.",
    mapFailed: "No se ha podido cargar el mapa. Comprueba la conexión y recarga la página.",
  },
};
