import { useEffect, useState } from "react";

import type { Country } from "../data/countries";
import { dayOf } from "./progress";
import { forgetProgress, isProgressChange, keepAnswer, openProgress } from "./progressStore";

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

    window.addEventListener("storage", follow);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      window.removeEventListener("storage", follow);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  /** Tells the day again, for a page that is in view at midnight. */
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
