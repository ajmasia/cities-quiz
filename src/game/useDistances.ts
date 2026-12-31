import { useState } from "react";

import { keepDistances, readDistances, type Distances } from "./distances";

/** The distances for the next game, and how to change them. */
export function useDistances() {
  const [distances, setDistances] = useState(readDistances);

  function change(next: Distances) {
    setDistances(next);
    keepDistances(next);
  }

  return [distances, change] as const;
}
