import { useEffect, useState } from "react";
import { Layer, Source } from "react-map-gl/maplibre";

import { animate } from "../fx/motion";
import type { Position } from "../game/locate";

interface Props {
  pin: Position;
  capital: Position;
}

/** The line that goes from the pin to the capital when the player confirms. */
export function AnswerLine({ pin, capital }: Props) {
  const [drawn, setDrawn] = useState(0);

  useEffect(() => animate(1100, setDrawn), []);

  return (
    <Source
      type="geojson"
      data={{
        type: "LineString",
        coordinates: [
          [pin.longitude, pin.latitude],
          [
            pin.longitude + (capital.longitude - pin.longitude) * drawn,
            pin.latitude + (capital.latitude - pin.latitude) * drawn,
          ],
        ],
      }}
    >
      <Layer
        type="line"
        layout={{ "line-cap": "round" }}
        paint={{ "line-color": "#ff5a36", "line-width": 3, "line-dasharray": [1, 2] }}
      />
    </Source>
  );
}
