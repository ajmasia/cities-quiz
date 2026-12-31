import type { GeoJSONSource } from "maplibre-gl";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";

import { keepLayers, readLayers, type Layer, type LoadedLayer } from "./layers";
import riversUrl from "./rivers.json?url";

async function loadRivers(signal: AbortSignal) {
  const response = await fetch(riversUrl, { signal });

  if (!response.ok) throw new Error(`${response.url} answered ${response.status}`);

  return (await response.json()) as Parameters<GeoJSONSource["setData"]>[0];
}

/** The layers the player has turned on, and the ones that could not be loaded. */
export function useLayers(map: RefObject<MapRef | null>, isReady: boolean) {
  const [layers, setLayers] = useState(readLayers);
  const [failed, setFailed] = useState<LoadedLayer[]>([]);
  const hasRivers = useRef(false);

  const fail = useCallback(
    (layer: LoadedLayer) => setFailed((all) => (all.includes(layer) ? all : [...all, layer])),
    [],
  );

  const forget = useCallback(
    (layer: Layer) =>
      setFailed((all) =>
        all.some((one) => one === layer) ? all.filter((one) => one !== layer) : all,
      ),
    [],
  );

  const failRelief = useCallback(() => fail("relief"), [fail]);
  const forgetRelief = useCallback(() => forget("relief"), [forget]);

  const wantsRivers = isReady && layers.rivers && !failed.includes("rivers");

  // They come once, and never before the map.
  useEffect(() => {
    if (!wantsRivers || hasRivers.current) return;

    const controller = new AbortController();

    loadRivers(controller.signal)
      .then((rivers) => {
        if (controller.signal.aborted) return;

        map.current?.getSource<GeoJSONSource>("rivers")?.setData(rivers);
        hasRivers.current = true;
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        console.error(error);
        fail("rivers");
      });

    return () => controller.abort();
  }, [wantsRivers, map, fail]);

  function toggle(layer: Layer) {
    const next = { ...layers, [layer]: !layers[layer] };

    setLayers(next);
    keepLayers(next);
    forget(layer);
  }

  function retry(layer: LoadedLayer) {
    // The rivers load again as soon as they have not failed.
    forget(layer);

    if (layer === "relief") map.current?.getMap().refreshTiles("relief");
  }

  return { layers, failed, toggle, retry, failRelief, forgetRelief };
}
