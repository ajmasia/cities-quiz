import { useEffect, useEffectEvent, useState } from "react";

import logo from "../logo-white.svg";
import { isMotionReduced } from "./motion";

/** The time the logo stays at least, so that it is not a flash, in milliseconds. */
const SHORTEST = 1100;

/** The time the cover takes to clear, as in `.loader-clearing`. */
const CLEARING = 1200;

interface Props {
  isDone: boolean;
  label: string;
  /** It starts to clear, and what is under it can come in. */
  onClear: () => void;
}

/** Covers the page while the map loads, and then clears like mist. */
export function Loader({ isDone, label, onClear }: Props) {
  const [stage, setStage] = useState<"covering" | "clearing" | "gone">("covering");
  const clear = useEffectEvent(onClear);
  const [openedAt] = useState(() => performance.now());

  useEffect(() => {
    if (!isDone) return;

    const wait = isMotionReduced() ? 0 : Math.max(openedAt + SHORTEST - performance.now(), 0);

    const clearing = setTimeout(() => {
      setStage(isMotionReduced() ? "gone" : "clearing");
      clear();
    }, wait);

    const gone = setTimeout(() => setStage("gone"), wait + CLEARING);

    return () => {
      clearTimeout(clearing);
      clearTimeout(gone);
    };
  }, [isDone, openedAt]);

  if (stage === "gone") return null;

  return (
    <div className={stage === "clearing" ? "loader loader-clearing" : "loader"}>
      <div className="loader-mark">
        <span />
        <span />
        <img src={logo} alt="" />
      </div>
      <output>{label}</output>
    </div>
  );
}
