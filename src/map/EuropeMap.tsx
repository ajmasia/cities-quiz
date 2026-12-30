import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Layer, Map, Marker, Source, type ErrorEvent, type MapRef } from "react-map-gl/maplibre";

import type { Position } from "../game/locate";
import type { Messages } from "../i18n/messages";
import { EUROPE, EUROPE_CENTER, europeWith, furthestZoom, keepInArea, MAX_ZOOM } from "./camera";
import { mapStyle } from "./style";
import { ZoomButton } from "./ZoomButton";

import "maplibre-gl/dist/maplibre-gl.css";
import "./map.css";

maplibregl.setWorkerUrl(workerUrl);

type Status = "loading" | "ready" | "noWebgl" | "mapFailed";

/** The keys that move or zoom the map, so the pin goes to its centre. */
const AIMING_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "+", "=", "-"];

/** What a game shows on the map and what the player does on it. */
export interface MapGame {
  pin: Position | undefined;
  /** The capital that was asked, once the player has confirmed the pin. */
  answer: Position | undefined;
  /** While the player moves the map with the keyboard, the pin moves with it. */
  onPin: (pin: Position, isAiming: boolean) => void;
  onConfirm: () => void;
}

interface Props {
  text: Messages;
  game: MapGame | undefined;
  /** What goes over the map once it has loaded. */
  children?: ReactNode;
}

/** Moves the map until the pin and the capital are in view. */
function showBoth(map: MapRef | null, pin: Position, answer: Position, duration: number) {
  const bounds = new maplibregl.LngLatBounds()
    .extend([pin.longitude, pin.latitude])
    .extend([answer.longitude, answer.latitude]);

  const height = map?.getContainer().clientHeight ?? 0;

  const padding = Math.min(64, height / 4);

  // The zoom buttons are on the right.
  map?.fitBounds(bounds, {
    padding: { top: padding, bottom: padding, left: padding, right: 80 },
    maxZoom: 6,
    duration,
  });
}

export function EuropeMap({ text, game, children }: Props) {
  const map = useRef<MapRef>(null);
  const frame = useRef<HTMLDivElement>(null);
  /** The player moves the map with the keyboard, and the pin stays at its centre. */
  const isAiming = useRef(false);
  /** The part of the world the camera stays on. */
  const area = useRef(EUROPE);
  const [status, setStatus] = useState<Status>("loading");
  const [zoomLimit, setZoomLimit] = useState<"in" | "out">();

  const { pin, answer } = game ?? {};
  const isPlacing = game !== undefined && answer === undefined;

  // MapLibre names its canvas only once, when it creates the map.
  useEffect(() => {
    if (status === "ready") map.current?.getCanvas().setAttribute("aria-label", text.map);
  }, [status, text]);

  // Every question starts with all of Europe in view, and the keyboard on the map.
  useEffect(() => {
    if (!isPlacing) return;

    isAiming.current = false;
    area.current = EUROPE;
    map.current?.easeTo({
      center: [EUROPE_CENTER.longitude, EUROPE_CENTER.latitude],
      zoom: 0,
    });
    map.current?.getCanvas().focus();
  }, [isPlacing]);

  useEffect(() => {
    if (!pin || !answer) return;

    isAiming.current = false;
    area.current = europeWith([pin, answer]);
    showBoth(map.current, pin, answer, 500);
  }, [pin, answer]);

  function sizeOfMap() {
    const { clientWidth: width = 0, clientHeight: height = 0 } = frame.current ?? {};

    return { width, height };
  }

  function start() {
    // The map always points north: turning it would only make the game confusing.
    map.current?.getMap().touchZoomRotate.disableRotation();
    map.current?.getMap().keyboard.disableRotation();
    updateZoomLimit();
    // MapLibre also says that the map has loaded after its borders have failed.
    setStatus((current) => (current === "loading" ? "ready" : current));
  }

  function updateZoomLimit() {
    const zoom = map.current?.getZoom() ?? 0;

    if (zoom >= MAX_ZOOM - 0.01) setZoomLimit("in");
    else setZoomLimit(zoom <= furthestZoom(sizeOfMap(), area.current) + 0.01 ? "out" : undefined);
  }

  /** Leaves the visible area in the page while the map is still, where the browser tests read it. */
  function publishBounds() {
    const bounds = map.current?.getBounds().toArray().flat();

    if (frame.current && bounds) frame.current.dataset.bounds = bounds.join(",");
  }

  function clearBounds() {
    delete frame.current?.dataset.bounds;
  }

  function placePin({ lat, lng }: maplibregl.LngLat) {
    if (isPlacing) game.onPin({ latitude: lat, longitude: lng }, isAiming.current);
  }

  function placePinAtCentre() {
    if (map.current) placePin(map.current.getCenter());
  }

  function handleMove() {
    updateZoomLimit();

    if (isAiming.current) placePinAtCentre();
  }

  function handleKey(event: KeyboardEvent) {
    if (!isPlacing || event.target !== map.current?.getCanvas()) return;

    if (event.key === "Enter" && !event.repeat) {
      // The same key press must not reach the button that takes the focus next.
      event.preventDefault();

      if (pin) game.onConfirm();
      else placePinAtCentre();
    }

    // With one of these, the key belongs to the browser.
    const hasModifier = event.ctrlKey || event.metaKey || event.altKey;

    if (AIMING_KEYS.includes(event.key) && !hasModifier && !isAiming.current) {
      isAiming.current = true;

      if (pin) map.current?.jumpTo({ center: [pin.longitude, pin.latitude] });
      else placePinAtCentre();
    }
  }

  function stopAiming() {
    isAiming.current = false;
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
    <div
      ref={frame}
      className="map"
      aria-busy={status === "loading"}
      onKeyDownCapture={handleKey}
      onPointerDownCapture={stopAiming}
      onWheelCapture={stopAiming}
    >
      <Map
        ref={map}
        mapLib={maplibregl}
        mapStyle={mapStyle}
        initialViewState={EUROPE_CENTER}
        transformConstrain={(center, zoom) =>
          keepInArea(sizeOfMap(), area.current, center, zoom, isAiming.current)
        }
        maxPitch={0}
        dragRotate={false}
        touchPitch={false}
        attributionControl={false}
        cursor={isPlacing ? "crosshair" : undefined}
        onLoad={start}
        onMoveStart={clearBounds}
        onMove={handleMove}
        onIdle={publishBounds}
        onResize={() => pin && answer && showBoth(map.current, pin, answer, 0)}
        onClick={({ lngLat }) => placePin(lngLat)}
        onError={fail}
      >
        {pin && answer && (
          <Source
            type="geojson"
            data={{
              type: "LineString",
              coordinates: [pin, answer].map(({ longitude, latitude }) => [longitude, latitude]),
            }}
          >
            <Layer
              type="line"
              layout={{ "line-cap": "round" }}
              paint={{ "line-color": "#ff5a36", "line-width": 3, "line-dasharray": [1, 2] }}
            />
          </Source>
        )}
        {answer && (
          <Marker longitude={answer.longitude} latitude={answer.latitude}>
            <span className="map-capital" />
          </Marker>
        )}
        {pin && (
          <Marker
            longitude={pin.longitude}
            latitude={pin.latitude}
            anchor="bottom"
            draggable={isPlacing}
            onDragEnd={({ lngLat }) => placePin(lngLat)}
          >
            <svg className="map-pin" viewBox="0 0 24 32" aria-hidden="true">
              <path d="M12 31C9.5 23 1.5 19 1.5 11.5a10.5 10.5 0 1 1 21 0C22.5 19 14.5 23 12 31Z" />
              <circle cx="12" cy="11.5" r="3.5" />
            </svg>
          </Marker>
        )}
      </Map>
      {game && (
        <div className="map-zoom">
          <ZoomButton
            label={text.zoomIn}
            sign="+"
            isAtLimit={zoomLimit === "in"}
            onZoom={() => map.current?.zoomIn()}
          />
          <ZoomButton
            label={text.zoomOut}
            sign="−"
            isAtLimit={zoomLimit === "out"}
            onZoom={() => map.current?.zoomOut()}
          />
        </div>
      )}
      {status === "loading" ? <output className="map-loading">{text.mapLoading}</output> : children}
    </div>
  );
}
