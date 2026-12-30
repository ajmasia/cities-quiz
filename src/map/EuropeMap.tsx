import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef, useState } from "react";
import { Map, type ErrorEvent, type MapRef } from "react-map-gl/maplibre";

import type { Messages } from "../i18n/messages";
import { EUROPE_CENTER, keepEurope } from "./camera";
import { mapStyle } from "./style";

import "maplibre-gl/dist/maplibre-gl.css";
import "./map.css";

maplibregl.setWorkerUrl(workerUrl);

type Status = "loading" | "ready" | "noWebgl" | "mapFailed";

export function EuropeMap({ text }: { text: Messages }) {
  const map = useRef<MapRef>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("loading");

  // MapLibre names its canvas only once, when it creates the map.
  useEffect(() => {
    if (status === "ready") map.current?.getCanvas().setAttribute("aria-label", text.map);
  }, [status, text]);

  function start() {
    // The map always points north: turning it would only make the game confusing.
    map.current?.getMap().touchZoomRotate.disableRotation();
    map.current?.getMap().keyboard.disableRotation();
    // MapLibre also says that the map has loaded after its borders have failed.
    setStatus((current) => (current === "loading" ? "ready" : current));
  }

  /** Leaves the visible area in the page, where the browser tests read it. */
  function publishBounds() {
    const bounds = map.current?.getBounds().toArray().flat();

    if (frame.current && bounds) frame.current.dataset.bounds = bounds.join(",");
  }

  function constrain(center: maplibregl.LngLat, zoom: number) {
    const { clientWidth: width = 0, clientHeight: height = 0 } = frame.current ?? {};

    return keepEurope({ width, height }, center, zoom);
  }

  function fail({ error }: ErrorEvent) {
    console.error(error);

    if (error instanceof maplibregl.GPUInitializationError) {
      setStatus("noWebgl");
    } else {
      setStatus((current) => (current === "loading" ? "mapFailed" : current));
    }
  }

  if (status === "noWebgl" || status === "mapFailed") {
    return (
      <div className="map map-message" role="alert">
        <p>{text[status]}</p>
      </div>
    );
  }

  return (
    <div ref={frame} className="map" aria-busy={status === "loading"}>
      <Map
        ref={map}
        mapLib={maplibregl}
        mapStyle={mapStyle}
        initialViewState={EUROPE_CENTER}
        transformConstrain={constrain}
        maxPitch={0}
        dragRotate={false}
        touchPitch={false}
        attributionControl={false}
        onLoad={start}
        onIdle={publishBounds}
        onError={fail}
      />
      <div className="map-zoom">
        <button type="button" aria-label={text.zoomIn} onClick={() => map.current?.zoomIn()}>
          <span aria-hidden="true">+</span>
        </button>
        <button type="button" aria-label={text.zoomOut} onClick={() => map.current?.zoomOut()}>
          <span aria-hidden="true">−</span>
        </button>
      </div>
    </div>
  );
}
