import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { useProgress } from "./useProgress";

afterEach(() => vi.useRealTimers());

test("a page that stays in view changes its day after midnight", () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 31, 23, 59, 30) });

  const { result } = renderHook(() => useProgress());
  const { today } = result.current;

  act(() => vi.advanceTimersByTime(60_000));

  expect(result.current.today).toBe(today + 1);
});
