import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  Map,
  Marker,
  type ErrorEvent,
  type MapLayerMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre";

import { countriesOf, type Area, type Country } from "../data/countries";
import { isMotionReduced } from "../fx/motion";
import type { Position } from "../game/locate";
import type { Messages } from "../i18n/messages";
import { AnswerLine } from "./AnswerLine";
import {
  centreOf,
  furthestZoom,
  inTurnOf,
  keepInRegion,
  keepOffPoles,
  longitudeIn,
  MAX_ZOOM,
  regionOfCountry,
  regions,
  regionWith,
  regionWithView,
  sizeOnScreen,
  viewOfCountry,
  type Region,
  type Size,
} from "./camera";
import { flyToMap, placeGlobe, turnGlobe } from "./globe";
import { MapPanel } from "./MapPanel";
import { pick } from "./pick";
import { loadRelief, RELIEF_PROTOCOL } from "./relief";
import {
  fadeLayers,
  globeLayers,
  hideLayers,
  LAYER_FADE,
  mapStyle,
  setVisible,
  showAntarctica,
  showCapitals,
  showLayers,
} from "./style";
import { useLayers } from "./useLayers";
import { ZoomButton } from "./ZoomButton";

import "maplibre-gl/dist/maplibre-gl.css";
import "./map.css";

maplibregl.setWorkerUrl(workerUrl);
maplibregl.addProtocol(RELIEF_PROTOCOL, loadRelief);

type Status = "loading" | "ready" | "noWebgl" | "mapFailed";

export type MapState = "loading" | "ready" | "failed";

/** The keys that move or zoom the map, so the pin goes to its centre. */
const AIMING_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "+", "=", "-"];

export interface Mark {
  /** The code of the country, as in the borders. */
  code: string;
  color: string;
}

/** What a game shows on the map and what the player does on it. */
export interface MapGame {
  area: Area;
  pin: Position | undefined;
  /** The countries already asked, with a colour that says how close each guess was. */
  marks: Mark[];
  /** The capital that was asked, once the player has confirmed the pin. */
  answer: Position | undefined;
  /** While the player moves the map with the keyboard, the pin moves with it. */
  onPin: (pin: Position, isAiming: boolean) => void;
  onConfirm: () => void;
}

/** What the player who explores sees on the map and does on it. */
export interface MapExplore {
  area: Area;
  chosen: Country | undefined;
  onChoose: (country: Country) => void;
}

/** The capital that Reverse asks. */
export interface MapReverse {
  area: Area;
  asked: Country;
  isAnswered: boolean;
  /** The countries already asked, green or red. */
  marks: Mark[];
}

/** The colour of the country chosen: the one of a choice on the start, and none of a guess. */
const CHOSEN = "#dff6fa";

interface Props {
  text: Messages;
  /** The page has stopped covering the map. */
  isOpen: boolean;
  /** The map has loaded, or never will. */
  onState: (state: MapState) => void;
  game: MapGame | undefined;
  explore: MapExplore | undefined;
  reverse: MapReverse | undefined;
  /** The flight to an area has ended, or the player has left it. */
  onFlight: (hasLanded: boolean) => void;
  /** What goes over the map once it has loaded. */
  children?: ReactNode;
}

/** The hand closes over the whole page, because a drag also goes over the panels. */
const closeHand = () => document.documentElement.classList.add("is-dragging");

const openHand = () => document.documentElement.classList.remove("is-dragging");

/** Free pixels between the panels that float over the map and what has to be seen. */
const GAP = 8;

/**
 * What the panels of a game cover at the top and at the bottom of the map. It is read from the page,
 * because they grow with a long question or note. Their animations do not change these numbers.
 */
function covered(frame: HTMLElement | null) {
  const question = frame?.parentElement?.querySelector<HTMLElement>(".question");
  const panel = frame?.parentElement?.querySelector<HTMLElement>(".panel");

  const top = question ? question.offsetTop + question.offsetHeight + GAP : 0;

  // On a phone the zoom buttons go right under the question: see `.map-zoom`.
  frame?.style.setProperty("--under-question", `${top}px`);

  return {
    top,
    bottom: frame && panel ? frame.clientHeight - panel.offsetTop + GAP : 0,
    left: 0,
    right: 0,
  };
}

/** The centre of the part of the map that these panels leave free, in pixels. */
const freeCentre = ({ width, height }: Size, { top, bottom }: { top: number; bottom: number }) =>
  [width / 2, (top + height - bottom) / 2] as [number, number];

/** The room that a pin takes over its place, in pixels. */
const PIN_HEIGHT = 56;

/** The room that the point of a capital takes on each side, in pixels. */
const POINT_ROOM = 14;

/** The colour of each country already asked, as MapLibre reads it. */
function colorsOf(marks: Mark[]): string | maplibregl.ExpressionSpecification {
  if (marks.length === 0) return "transparent";

  const pairs = marks.flatMap(({ code, color }) => [code, color]);

  // Its type cannot say that the list goes on in pairs.
  return [
    "match",
    ["get", "code"],
    ...pairs,
    "transparent",
  ] as unknown as maplibregl.ExpressionSpecification;
}

export function WorldMap({
  text,
  game,
  explore,
  reverse,
  isOpen,
  onState,
  onFlight,
  children,
}: Props) {
  const map = useRef<MapRef>(null);
  const frame = useRef<HTMLDivElement>(null);
  /** The player moves the map with the keyboard, and the pin stays at its centre. */
  const isAiming = useRef(false);
  /** Out of a game and during the flight, nothing holds the camera. */
  const isFree = useRef(true);
  /** The player has a finger or a button down on the map. */
  const isHeld = useRef(false);
  const hasPlayed = useRef(false);
  /** What the panels cover, as it was when the camera last moved for them. */
  const hud = useRef({ top: 0, bottom: 0, left: 0, right: 0 });
  /** The part of the world the camera stays on. */
  const region = useRef(regions.world);
  const [status, setStatus] = useState<Status>("loading");
  /** The flight has ended, and the map takes what the player does. */
  const [hasLanded, setHasLanded] = useState(false);
  const [zoomLimit, setZoomLimit] = useState<"in" | "out">();
  const { layers, failed, toggle, retry, failRelief, forgetFailures } = useLayers(
    map,
    status === "ready",
  );

  const tellState = useEffectEvent(onState);

  useEffect(() => {
    tellState(status === "loading" || status === "ready" ? status : "failed");
  }, [status]);

  const { pin, answer } = game ?? {};
  const area = (game ?? explore ?? reverse)?.area ?? "world";
  const isPlacing = game !== undefined && answer === undefined;

  const isIntro = game === undefined && explore === undefined && reverse === undefined;
  const isExploring = explore !== undefined;
  const isReverse = reverse !== undefined;
  const chosen = explore?.chosen;
  /** The capital of Reverse whose name the player has to say. */
  const quizzed = reverse && !reverse.isAnswered ? reverse.asked : undefined;
  const isQuizzing = quizzed !== undefined;
  /** The country that stays in view when a panel grows: the one chosen, or the one just answered. */
  const shown = reverse?.isAnswered ? reverse.asked : chosen;
  const asked = (game ?? reverse)?.marks;
  const marks = useMemo(
    () => (chosen ? [{ code: chosen.code, color: CHOSEN }] : (asked ?? [])),
    [chosen, asked],
  );

  const fullSize = useCallback((): Size => {
    const { clientWidth: width = 0, clientHeight: height = 0 } = frame.current ?? {};

    return { width, height };
  }, []);

  /** The part of the map that no panel covers. */
  const sizeOfMap = useCallback((): Size => {
    const { width, height } = fullSize();

    return { width, height: height - hud.current.top - hud.current.bottom };
  }, [fullSize]);

  /** The region, made larger where it takes to hold where the map is now: it never jumps to its limits. */
  const regionFromHere = useCallback(
    (whole: Region): Region => {
      const world = map.current?.getMap();

      if (!world) return whole;

      const place = maplibregl.MercatorCoordinate.fromLngLat(world.getCenter());
      const now = { x: inTurnOf(whole, place.x), y: place.y, zoom: world.getZoom() };

      return regionWithView(whole, fullSize(), hud.current, now);
    },
    [fullSize],
  );

  /** Moves the map until all of the area is in view, in the room that the panels leave. */
  const showArea = useCallback(
    (duration?: number) => {
      hud.current = covered(frame.current);
      // Once there, `keepToArea` takes the limits back to the area.
      region.current = regionFromHere(regions[area]);
      map.current?.easeTo({
        center: centreOf(sizeOfMap(), regions[area]),
        zoom: furthestZoom(sizeOfMap(), regions[area]),
        padding: hud.current,
        ...(duration !== undefined && { duration }),
      });
    },
    [area, sizeOfMap, regionFromHere],
  );

  /** Moves the map until the pin and the capital are in view, and no panel or button covers them. */
  const showBoth = useCallback(
    (from: Position, to: Position, duration: number) => {
      const bounds = new maplibregl.LngLatBounds()
        .extend([from.longitude, from.latitude])
        .extend([to.longitude, to.latitude]);

      const now = covered(frame.current);
      const free = Math.min(56, (fullSize().height - now.top - now.bottom) / 5);

      // The map already leaves room for the panels of the question, and the answer can be taller. The
      // pin goes up from its place, and the zoom buttons are on the right.
      map.current?.fitBounds(bounds, {
        padding: {
          top: Math.max(now.top - hud.current.top, 0) + Math.max(free, PIN_HEIGHT),
          bottom: Math.max(now.bottom - hud.current.bottom, 0) + free / 2,
          left: 48,
          right: 80,
        },
        maxZoom: 6,
        duration,
      });
    },
    [fullSize],
  );

  /**
   * Makes room for the card, and moves the map to the country chosen when it is out of view, covered
   * or too small. The map stays where it is for the rest, and when the card closes.
   */
  const showChosen = useCallback(
    (country: Country | undefined, duration: number) => {
      const world = map.current?.getMap();

      if (!world) return;

      const size = fullSize();

      hud.current = covered(frame.current);

      const { lng, lat } = world.unproject(freeCentre(size, hud.current));
      const place = maplibregl.MercatorCoordinate.fromLngLat([lng, lat]);
      const x = inTurnOf(regions[area], place.x);
      const { y } = place;
      const now = { x, y, zoom: world.getZoom() };
      const view = country
        ? viewOfCountry(size, hud.current, regionOfCountry(country.code, x), now)
        : now;

      // It holds where the map is and where it goes, so no limit cuts the way between them.
      region.current = [now, view].reduce(
        (whole, one) => regionWithView(whole, size, hud.current, one),
        regions[area],
      );

      // The padding changes with no movement: the same place is at the new centre.
      world.jumpTo({ center: [lng, lat], padding: hud.current });

      if (view !== now) {
        const center = new maplibregl.MercatorCoordinate(view.x, view.y).toLngLat();

        world.easeTo({ center, zoom: view.zoom, padding: hud.current, duration });
      }
    },
    [area, fullSize],
  );

  // MapLibre names its canvas only once, when it creates the map.
  useEffect(() => {
    const canvas = map.current?.getCanvas();

    if (status !== "ready" || !canvas) return;

    const name = isReverse ? text.mapReverse : text.map;

    canvas.setAttribute("aria-label", name(text.areas[area]));
    // The keyboard does nothing on the globe, so it does not stop there.
    canvas.tabIndex = isIntro ? -1 : 0;
  }, [status, text, area, isIntro, isReverse]);

  useEffect(() => {
    const world = map.current?.getMap();

    if (status !== "ready" || !world) return;

    const codes = marks.map(({ code }) => code);

    // MapLibre does nothing when they are the same as before.
    world.setFilter("marks", ["in", ["get", "code"], ["literal", codes]]);
    world.setPaintProperty("marks", "fill-color", colorsOf(marks));
  }, [marks, status]);

  // The player can let go anywhere: over a panel, or out of the window.
  useEffect(() => {
    const letGo = () => {
      isHeld.current = false;
      openHand();
    };

    const events = ["pointerup", "pointercancel", "blur"];

    for (const event of events) window.addEventListener(event, letGo);

    return () => {
      letGo();

      for (const event of events) window.removeEventListener(event, letGo);
    };
  }, []);

  // From space there are only continents: the borders come with the flight.
  useEffect(() => {
    const world = map.current?.getMap();

    if (status !== "ready" || !world) return;

    if (isIntro) {
      setVisible(world, globeLayers, true);
      fadeLayers(world);

      // Coming back from a game, the borders fade before they go.
      const timer = setTimeout(() => hideLayers(world), hasPlayed.current ? LAYER_FADE : 0);

      return () => clearTimeout(timer);
    }

    // The globe is under the map until all of it has been drawn.
    const hideGlobe = () => setVisible(world, globeLayers, false);

    showAntarctica(world, false);
    showLayers(world, layers);
    world.once("idle", hideGlobe);

    return () => {
      world.off("idle", hideGlobe);
    };
  }, [isIntro, status, layers]);

  // The points come once the globe is flat.
  useEffect(() => {
    const world = map.current?.getMap();

    if (status !== "ready" || !world) return;

    showCapitals(world, isExploring && hasLanded ? area : undefined);
  }, [status, isExploring, hasLanded, area]);

  useEffect(() => {
    if ((isExploring || shown) && hasLanded) showChosen(shown, 900);
  }, [isExploring, hasLanded, shown, showChosen]);

  useEffect(() => onFlight(hasLanded), [hasLanded, onFlight]);

  useEffect(() => {
    const world = map.current?.getMap();

    if (!isOpen || status !== "ready" || !isIntro || !world) return;

    isFree.current = true;

    return turnGlobe(world, {
      isFirst: !hasPlayed.current,
      size: fullSize,
      isHeld: () => isHeld.current,
      onRound: () => showAntarctica(world, true),
    });
  }, [isIntro, status, isOpen, fullSize]);

  // The game starts with a flight from space to its area, while the globe becomes flat.
  useEffect(() => {
    const world = map.current?.getMap();

    if (isIntro || !world) return;

    hasPlayed.current = true;
    // The last game may have been left while aiming.
    isAiming.current = false;
    // Each game asks again for what the last one could not load.
    forgetFailures();

    const landing = () => {
      hud.current = covered(frame.current);

      const size = sizeOfMap();

      return {
        center: centreOf(size, regions[area]),
        zoom: furthestZoom(size, regions[area]),
        padding: hud.current,
      };
    };

    const stop = flyToMap(world, landing, () => {
      region.current = regions[area];
      isFree.current = false;
      setHasLanded(true);
    });

    return () => {
      stop();
      setHasLanded(false);
    };
  }, [isIntro, area, sizeOfMap, forgetFailures]);

  // Every question starts with all of its area in view, and the keyboard on the map.
  useEffect(() => {
    if (!isPlacing && !isQuizzing) return;

    // In Reverse it goes to the choices.
    if (isPlacing) map.current?.getCanvas().focus();

    // The flight to the first question goes to the same place.
    if (isFree.current) return;

    isAiming.current = false;
    showArea();
  }, [isPlacing, isQuizzing, showArea]);

  useEffect(() => {
    if (!pin || !answer) return;

    isAiming.current = false;
    region.current = regionFromHere(regionWith(regions[area], [answer, pin]));
    showBoth(pin, answer, 900);
  }, [pin, answer, area, showBoth, regionFromHere]);

  function updateZoomLimit() {
    const zoom = map.current?.getZoom() ?? 0;

    if (zoom >= MAX_ZOOM - 0.01) setZoomLimit("in");
    else setZoomLimit(zoom <= furthestZoom(sizeOfMap(), region.current) + 0.01 ? "out" : undefined);
  }

  /** Whether a place is on the part of the map that no panel covers. */
  function isInView({ longitude, latitude }: Position) {
    const { width, height } = fullSize();
    const world = map.current;

    if (!world) return false;

    // The map may show it in another turn round the world.
    const turn = 360 * Math.round((world.getCenter().lng - longitude) / 360);
    const point = world.project([longitude + turn, latitude]);

    return (
      point.x > POINT_ROOM &&
      point.x < width - POINT_ROOM &&
      point.y > hud.current.top + POINT_ROOM &&
      point.y < height - hud.current.bottom - POINT_ROOM
    );
  }

  function handleResize() {
    const world = map.current?.getMap();

    if (!world) return;

    if (isIntro) {
      // A globe that turns takes its new size by itself.
      if (isMotionReduced()) placeGlobe(world, fullSize());
    } else if (!isFree.current) {
      const isWhole =
        zoomLimit === "out" &&
        (isPlacing || isQuizzing || (isExploring && !chosen)) &&
        !isAiming.current;

      // While the player explores, it may also hold where the map was before turning.
      if (isWhole) region.current = regions[area];

      hud.current = covered(frame.current);
      world.jumpTo({
        padding: hud.current,
        // A phone that turns with all of the area in view still has it in view.
        ...(isWhole && {
          center: centreOf(sizeOfMap(), region.current),
          zoom: furthestZoom(sizeOfMap(), region.current),
        }),
      });
      updateZoomLimit();

      if (pin && answer) showBoth(pin, answer, 0);

      if (shown) showChosen(shown, 0);

      if (quizzed && !isInView(quizzed.capital)) showArea(0);
    }
  }

  /** The last step out goes to where the whole area is in view, and not only as far. */
  function zoomOut() {
    const furthest = furthestZoom(sizeOfMap(), region.current);
    const zoom = (map.current?.getZoom() ?? 0) - 1;

    if (zoom > furthest) map.current?.easeTo({ zoom });
    else map.current?.easeTo({ zoom: furthest, center: centreOf(sizeOfMap(), region.current) });
  }

  function start() {
    // MapLibre also says that the map has loaded after its borders have failed.
    setStatus((current) => (current === "loading" ? "ready" : current));
  }

  /**
   * Leaves the visible area in the page while the map of a game is still, where the browser tests read
   * it. On a slow machine, MapLibre is also idle between two steps of the globe or the flight.
   */
  function publishBounds() {
    if (isFree.current) return;

    const bounds = map.current?.getBounds().toArray().flat();

    if (frame.current && bounds) frame.current.dataset.bounds = bounds.join(",");
  }

  function clearBounds() {
    delete frame.current?.dataset.bounds;
  }

  function placePin({ lat, lng }: maplibregl.LngLat) {
    // A tap during the flight would fall on a globe that is moving.
    if (isPlacing && !isFree.current) {
      game.onPin({ latitude: lat, longitude: lng }, isAiming.current);
    }
  }

  /** Chooses the country under a tap, or the one whose capital is near it. */
  function choose({ lngLat, point }: MapLayerMouseEvent) {
    const world = map.current?.getMap();

    if (!explore || !world || isFree.current) return;

    const [land] = world.queryRenderedFeatures(point, { layers: ["land"] });
    const countries = countriesOf(area);

    const points = countries.map(({ code, capital: { longitude, latitude } }) => {
      // The map may show it in another turn round the world.
      const turn = 360 * Math.round((lngLat.lng - longitude) / 360);
      const place = world.project([longitude + turn, latitude]);

      return {
        code,
        distance: place.dist(point),
        size: sizeOnScreen(regionOfCountry(code), world.getZoom()),
      };
    });

    const under = countries.find(({ code }) => code === land?.properties.code)?.code;
    const code = pick(points, land ? (under ?? "notAsked") : "sea");
    const country = countries.find((candidate) => candidate.code === code);

    if (country) explore.onChoose(country);
  }

  function placePinAtCentre() {
    if (map.current) placePin(map.current.getCenter());
  }

  function handleMove() {
    // The globe has no pin and no limits.
    if (isFree.current) return;

    updateZoomLimit();

    if (isAiming.current) placePinAtCentre();
  }

  /** During a question, the limits are the ones of the area as soon as the map is inside them. */
  function keepToArea() {
    const world = map.current?.getMap();

    if (!world || isFree.current || (!isPlacing && !isQuizzing)) return;

    const center = world.getCenter();
    const zoom = world.getZoom();
    const kept = keepInRegion(sizeOfMap(), regions[area], center, zoom);

    if (kept.center.distanceTo(center) > 1000 || Math.abs(kept.zoom - zoom) > 0.001) return;

    region.current = regions[area];
    updateZoomLimit();
  }

  function handleKey(event: KeyboardEvent) {
    if (!isPlacing || isFree.current || event.target !== map.current?.getCanvas()) return;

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

  function hold({ target, button, ctrlKey }: PointerEvent) {
    stopAiming();
    // Only what can drag the map holds it. The menu of a right click also keeps its release.
    isHeld.current = target === map.current?.getCanvas() && button === 0 && !ctrlKey;
  }

  function fail({ error, ...event }: ErrorEvent) {
    console.error(error);

    // MapLibre says where an error comes from, and its type does not.
    if ("sourceId" in event && event.sourceId === "relief") {
      failRelief();

      return;
    }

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
      className={isIntro ? "map" : "map map-playing"}
      aria-busy={status === "loading"}
      onKeyDownCapture={handleKey}
      onPointerDownCapture={hold}
      onWheelCapture={stopAiming}
    >
      <Map
        ref={map}
        mapLib={maplibregl}
        mapStyle={mapStyle}
        initialViewState={{ longitude: -40, latitude: 22, zoom: 0 }}
        transformConstrain={(center, zoom) =>
          isFree.current
            ? keepOffPoles(center, zoom)
            : keepInRegion(sizeOfMap(), region.current, center, zoom)
        }
        maxPitch={0}
        dragRotate={false}
        touchPitch={false}
        attributionControl={false}
        cursor={isPlacing ? "crosshair" : isExploring ? "pointer" : undefined}
        onLoad={start}
        onDragStart={closeHand}
        onDragEnd={openHand}
        onMoveStart={clearBounds}
        onMove={handleMove}
        onMoveEnd={keepToArea}
        onIdle={publishBounds}
        onResize={handleResize}
        onClick={(event) => {
          placePin(event.lngLat);
          choose(event);
        }}
        onError={fail}
      >
        {pin && answer && <AnswerLine pin={pin} capital={answer} />}
        {answer && (
          <Marker longitude={answer.longitude} latitude={answer.latitude}>
            <span className="map-capital" />
          </Marker>
        )}
        {chosen && hasLanded && (
          <Marker
            longitude={chosen.capital.longitude}
            latitude={chosen.capital.latitude}
            style={{ pointerEvents: "none" }}
          >
            <span className="map-capital map-chosen" />
          </Marker>
        )}
        {reverse && hasLanded && (
          <Marker
            key={reverse.asked.code}
            // A wide window shows the world more than once, and it goes where the area is.
            longitude={longitudeIn(regions[area], reverse.asked.capital.longitude)}
            latitude={reverse.asked.capital.latitude}
            style={{ pointerEvents: "none" }}
          >
            <span className="map-capital map-asked" />
          </Marker>
        )}
        {pin && (
          <Marker
            longitude={pin.longitude}
            latitude={pin.latitude}
            anchor="bottom"
            draggable={isPlacing}
            onDragStart={closeHand}
            onDragEnd={({ lngLat }) => {
              openHand();
              placePin(lngLat);
            }}
          >
            <svg className="map-pin" viewBox="0 0 24 32" aria-hidden="true">
              <path d="M12 31C9.5 23 1.5 19 1.5 11.5a10.5 10.5 0 1 1 21 0C22.5 19 14.5 23 12 31Z" />
              <circle cx="12" cy="11.5" r="3.5" />
            </svg>
          </Marker>
        )}
      </Map>
      {!isIntro && (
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
            onZoom={zoomOut}
          />
          <MapPanel text={text} layers={layers} failed={failed} onToggle={toggle} onRetry={retry} />
        </div>
      )}
      {status === "ready" && children}
    </div>
  );
}
