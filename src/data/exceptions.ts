import type { Translated } from "../i18n/language";
import type { City } from "./countries";

export interface CapitalException {
  /** Cities that count as right besides the capital that is asked. */
  accepted: readonly City[];
  note: Translated;
}

/**
 * The countries whose capital needs an explanation, by country code. The owner of the game reviews
 * this table: change it together with the one in docs/data.md.
 */
export const exceptions: Readonly<Record<string, CapitalException>> = {
  BI: {
    accepted: [
      { name: { en: "Bujumbura", es: "Buyumbura" }, longitude: 29.3611, latitude: -3.3825 },
    ],
    note: {
      en: "Gitega has been the political capital since 2019. Bujumbura, the economic capital, is also accepted.",
      es: "Guitega es la capital política desde 2019. También se acepta Buyumbura, la capital económica.",
    },
  },
  BJ: {
    accepted: [{ name: { en: "Cotonou", es: "Cotonú" }, longitude: 2.4167, latitude: 6.3667 }],
    note: {
      en: "Porto-Novo is the capital. Cotonou, the seat of government, is also accepted.",
      es: "Porto Novo es la capital. También se acepta Cotonú, la sede del Gobierno.",
    },
  },
  BO: {
    accepted: [{ name: { en: "La Paz", es: "La Paz" }, longitude: -68.1333, latitude: -16.4958 }],
    note: {
      en: "Sucre is the capital. La Paz, the seat of government, is also accepted.",
      es: "Sucre es la capital. También se acepta La Paz, la sede del Gobierno.",
    },
  },
  CH: {
    accepted: [],
    note: {
      en: "Swiss law names Bern the federal city, not the capital.",
      es: "La ley suiza llama a Berna ciudad federal, no capital.",
    },
  },
  CI: {
    accepted: [{ name: { en: "Abidjan", es: "Abiyán" }, longitude: -4.0267, latitude: 5.3364 }],
    note: {
      en: "Yamoussoukro is the official capital. Abidjan, the economic capital, where most of the government still works, is also accepted.",
      es: "Yamusukro es la capital oficial. También se acepta Abiyán, la capital económica, donde sigue la mayor parte del Gobierno.",
    },
  },
  GQ: {
    accepted: [{ name: { en: "Malabo", es: "Malabo" }, longitude: 8.7737, latitude: 3.7521 }],
    note: {
      en: "Ciudad de la Paz has been the capital since January 2026. Malabo, the capital until then, is also accepted.",
      es: "Ciudad de la Paz es la capital desde enero de 2026. También se acepta Malabo, que lo era hasta entonces.",
    },
  },
  IL: {
    accepted: [{ name: { en: "Tel Aviv", es: "Tel Aviv" }, longitude: 34.78, latitude: 32.08 }],
    note: {
      en: "Israel names Jerusalem as its capital, but the status of the city is disputed. Tel Aviv, where most embassies are, is also accepted.",
      es: "Israel considera Jerusalén su capital, pero el estatus de la ciudad está en disputa. También se acepta Tel Aviv, donde está la mayoría de las embajadas.",
    },
  },
  LK: {
    accepted: [{ name: { en: "Colombo", es: "Colombo" }, longitude: 79.8606, latitude: 6.9267 }],
    note: {
      en: "Sri Jayawardenepura Kotte is the official capital and the seat of parliament. Colombo, the commercial capital, is also accepted.",
      es: "Sri Jayawardenepura Kotte es la capital oficial y la sede del Parlamento. También se acepta Colombo, la capital comercial.",
    },
  },
  ME: {
    accepted: [{ name: { en: "Cetinje", es: "Cetinje" }, longitude: 18.9247, latitude: 42.3894 }],
    note: {
      en: "Podgorica is the capital. Cetinje, the Old Royal Capital, is also accepted.",
      es: "Podgorica es la capital. También se acepta Cetinje, la antigua capital real.",
    },
  },
  MY: {
    accepted: [{ name: { en: "Putrajaya", es: "Putrajaya" }, longitude: 101.69, latitude: 2.93 }],
    note: {
      en: "Kuala Lumpur is the capital. Putrajaya, the administrative centre of the government, is also accepted.",
      es: "Kuala Lumpur es la capital. También se acepta Putrajaya, el centro administrativo del Gobierno.",
    },
  },
  NL: {
    accepted: [{ name: { en: "The Hague", es: "La Haya" }, longitude: 4.31, latitude: 52.08 }],
    note: {
      en: "Amsterdam is the capital. The Hague, the seat of government, is also accepted.",
      es: "Ámsterdam es la capital. También se acepta La Haya, la sede del Gobierno.",
    },
  },
  NR: {
    accepted: [],
    note: {
      en: "Naoero, called Nauru until 2026, has no official capital. Yaren is the district where its parliament and government are.",
      es: "Naoero, llamado Nauru hasta 2026, no tiene capital oficial. Yaren es el distrito donde están su Parlamento y su Gobierno.",
    },
  },
  PS: {
    accepted: [
      {
        name: { en: "East Jerusalem", es: "Jerusalén Este" },
        longitude: 35.2339,
        latitude: 31.7834,
      },
    ],
    note: {
      en: "The Palestinian government is in Ramallah. East Jerusalem, which Palestine claims as its capital, is also accepted: the status of Jerusalem is disputed.",
      es: "El Gobierno palestino está en Ramala. También se acepta Jerusalén Este, que Palestina reclama como capital: el estatus de Jerusalén está en disputa.",
    },
  },
  SZ: {
    accepted: [{ name: { en: "Lobamba", es: "Lobamba" }, longitude: 31.2064, latitude: -26.4465 }],
    note: {
      en: "Mbabane is the administrative capital. Lobamba, the seat of the monarchy and of parliament, is also accepted.",
      es: "Mbabane es la capital administrativa. También se acepta Lobamba, la sede de la monarquía y del Parlamento.",
    },
  },
  TZ: {
    accepted: [
      { name: { en: "Dar es Salaam", es: "Dar es-Salaam" }, longitude: 39.2803, latitude: -6.8161 },
    ],
    note: {
      en: "Dodoma is the capital. Dar es Salaam, the former capital and the largest city, is also accepted.",
      es: "Dodoma es la capital. También se acepta Dar es-Salaam, la antigua capital y la ciudad más grande.",
    },
  },
  YE: {
    accepted: [{ name: { en: "Aden", es: "Adén" }, longitude: 45.0333, latitude: 12.8 }],
    note: {
      en: "Sanaa is the constitutional capital. Aden, the temporary capital of the internationally recognised government, is also accepted.",
      es: "Saná es la capital según la Constitución. También se acepta Adén, la capital provisional del Gobierno reconocido internacionalmente.",
    },
  },
  ZA: {
    accepted: [
      { name: { en: "Cape Town", es: "Ciudad del Cabo" }, longitude: 18.4239, latitude: -33.9253 },
      { name: { en: "Bloemfontein", es: "Bloemfontein" }, longitude: 26.2167, latitude: -29.1 },
    ],
    note: {
      en: "South Africa has three capitals, and all are accepted: Pretoria is the administrative one, Cape Town the legislative one and Bloemfontein the judicial one.",
      es: "Sudáfrica tiene tres capitales y se aceptan todas: Pretoria es la administrativa, Ciudad del Cabo la legislativa y Bloemfontein la judicial.",
    },
  },
};
