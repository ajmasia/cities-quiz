import { useRef, type FocusEvent } from "react";

import type { Messages } from "../i18n/messages";
import { LAYERS, LOADED_LAYERS, type Layer, type Layers, type LoadedLayer } from "./layers";

interface Props {
  text: Messages;
  layers: Layers;
  failed: LoadedLayer[];
  onToggle: (layer: Layer) => void;
  onRetry: (layer: LoadedLayer) => void;
}

/** The button that opens what the map shows, and its panel. The browser closes it with Escape or a tap out. */
export function MapPanel({ text, layers, failed, onToggle, onRetry }: Props) {
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  /** With the keyboard, what the player goes to must not stay under the panel. */
  function handleBlur({ relatedTarget }: FocusEvent) {
    // The button closes the panel by itself, and would open it again.
    if (!relatedTarget || relatedTarget === button.current) return;

    if (!panel.current?.contains(relatedTarget)) panel.current?.hidePopover();
  }

  function retry(layer: LoadedLayer) {
    // The button goes away with the message.
    panel.current?.querySelector<HTMLElement>(`[name="${layer}"]`)?.focus();
    onRetry(layer);
  }

  return (
    <>
      <button ref={button} type="button" aria-label={text.mapOptions} popoverTarget="map-panel">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m12 4 9 5-9 5-9-5ZM3.5 13.5 12 18.5l8.5-5" />
        </svg>
      </button>
      <div ref={panel} id="map-panel" className="map-panel" popover="auto" onBlur={handleBlur}>
        <fieldset>
          <legend>{text.layers}</legend>
          {LAYERS.map((layer) => (
            <label key={layer}>
              {text[layer]}
              <input
                type="checkbox"
                name={layer}
                checked={layers[layer]}
                onChange={() => onToggle(layer)}
              />
            </label>
          ))}
        </fieldset>
        {LOADED_LAYERS.filter((layer) => failed.includes(layer)).map((layer) => (
          <div key={layer} className="map-panel-failed">
            <p id={`failed-${layer}`} role="alert">
              {text.layerFailed[layer]}
            </p>
            <button type="button" aria-describedby={`failed-${layer}`} onClick={() => retry(layer)}>
              {text.tryAgain}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
