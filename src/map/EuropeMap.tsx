import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef, useState } from "react";
import { Map, type ErrorEvent, type MapRef } from "react-map-gl/maplibre";

import type { Messages } from "../i18n/messages";
import { EUROPE, MAP_BOUNDS, MAX_ZOOM, mapStyle } from "./style";

import "maplibre-gl/dist/maplibre-gl.css";
import "./map.css";

maplibregl.setWorkerUrl(workerUrl);

type Status = "loading" | "ready" | "noWebgl" | "mapFailed";

export function EuropeMap({ text }: { text: Messages }) {
  const map = useRef<MapRef>(null);
  const [status, setStatus] = useState<Status>("loading");

  // MapLibre names its canvas only once, when it creates the map.
  useEffect(() => {
    if (status === "ready") map.current?.getCanvas().setAttribute("aria-label", text.map);
  }, [status, text]);

  function start() {
    // The map always points north: turning it would only make the game confusing.
    map.current?.getMap().touchZoomRotate.disableRotation();
    map.current?.getMap().keyboard.disableRotation();
    setStatus("ready");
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
    <div className="map" aria-busy={status === "loading"}>
      <Map
        ref={map}
        mapLib={maplibregl}
        mapStyle={mapStyle}
        initialViewState={{ bounds: EUROPE, fitBoundsOptions: { padding: 8 } }}
        maxBounds={MAP_BOUNDS}
        maxZoom={MAX_ZOOM}
        maxPitch={0}
        dragRotate={false}
        touchPitch={false}
        attributionControl={false}
        onLoad={start}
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
