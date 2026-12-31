import { useEffect, useState } from "react";

import type { Country } from "../data/countries";
import { dayOf } from "./progress";
import { forgetProgress, isProgressChange, keepAnswer, openProgress } from "./progressStore";

/** How often a page that stays in view looks at the day, in milliseconds. */
const DAY_CHECK = 60_000;

/** What the player has learned, saved after each answer. */
export function useProgress() {
  const [kept, setKept] = useState(() => openProgress());
  const [today, setToday] = useState(() => dayOf(new Date()));

  // Another tab may have played, and a page left open may come back on another day.
  useEffect(() => {
    const refresh = () => {
      setToday(dayOf(new Date()));
      setKept(({ unsaved }) => openProgress(unsaved));
    };

    // Opening the progress writes for a moment, and must not wake the other tabs.
    const follow = (event: StorageEvent) => isProgressChange(event) && refresh();

    const timer = setInterval(() => setToday(dayOf(new Date())), DAY_CHECK);

    window.addEventListener("storage", follow);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", follow);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  /** Tells the day again, for what cannot wait for the next look. */
  function readDay() {
    const day = dayOf(new Date());

    setToday(day);

    return day;
  }

  function record({ code }: Country, isRight: boolean, isOnMap: boolean) {
    setKept(keepAnswer(kept, { code, day: readDay(), isRight, isOnMap }));
  }

  return {
    progress: kept.progress,
    isKept: kept.isKept,
    today,
    readDay,
    record,
    forget: () => setKept(forgetProgress()),
  };
}
