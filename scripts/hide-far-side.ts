import type { Plugin } from "vite";

/** The line of MapLibre's shader that hides the far side of the globe, too late while it bends. */
const TODAY =
  "result.z=mix(0.0,globePosition.z,clamp((u_projection_transition-z_globeness_threshold)/(1.0-z_globeness_threshold),0.0,1.0));";

/**
 * Halfway between a globe and a map, what is beyond the horizon, or on the other side of the pole,
 * folds over what the player sees. Each place is drawn only while its value here is over 0:
 *
 * - `horizon`: it is on the near side, and at most half a turn from the centre. MapLibre also draws
 *   the copies of the world at the sides of the flat map, and they would cross the globe.
 * - `opening`: the far side comes from the edge of the globe once nothing can fold, 65% flat.
 * - `unfolded`: the way from the globe to the map does not turn it over. It is the smallest stretch,
 *   in any direction, of a mix of both projections, and only counts until the globe is almost round.
 */
const BETTER = [
  "float bend=u_projection_transition;",
  "vec3 place=spherePos+origin;",
  "float planeSize=length(u_projection_clipping_plane.xyz);",
  "vec3 centre=u_projection_clipping_plane.xyz/planeSize;",
  "float horizon=(dot(spherePos,u_projection_clipping_plane.xyz)+u_projection_clipping_plane.w)/planeSize;",
  "vec4 middle=u_projection_matrix*vec4(centre-origin,1.0);",
  "float world=u_projection_fallback_matrix[0][0]/u_projection_tile_mercator_coords.z;",
  "float turns=(flatPosition.x-middle.x*flatPosition.w/middle.w)/world;",
  "float opening=2.0*clamp((0.35-bend)/0.25,0.0,1.0);",
  "horizon=min(horizon,1.0-2.0*abs(turns))+opening;",
  "float across=max(length(place.xz),0.000001);",
  "float centreAcross=max(length(centre.xz),0.000001);",
  "vec2 east=place.xz/across;",
  "vec2 centreEast=centre.xz/centreAcross;",
  "float cosTurn=dot(east,centreEast);",
  "float sinTurn=east.x*centreEast.y-east.y*centreEast.x;",
  "float wide=across*cosTurn;",
  "float tall=across*(across*centreAcross+place.y*centre.y*cosTurn);",
  "float skew=across*sinTurn*(centre.y-place.y)*0.5;",
  "float unfolded=bend*((wide+tall)*0.5-length(vec2((wide-tall)*0.5,skew)))+(1.0-bend)*centreAcross;",
  "unfolded+=2.0*clamp((bend-0.92)/0.08,0.0,1.0);",
  // It is set after the mix, because the depth is measured with the width of the result.
  "float visible=1.0-min(min(horizon,unfolded),0.5);",
].join("");

const MIX = "result.xyw=mix(flatPosition.xyw,globePosition.xyw,u_projection_transition);";

/** Changes the shader of the globe. It stops the build when a new MapLibre has another one. */
export function hideFarSide(code: string): string {
  if (code.split(TODAY + MIX).length !== 2) {
    throw new Error("MapLibre has changed the shader of its globe: see scripts/hide-far-side.ts");
  }

  return code.replace(TODAY + MIX, `${BETTER}${MIX}result.z=visible*result.w;`);
}

export function farSide(): Plugin {
  let isDone = false;

  return {
    name: "hide-far-side",
    transform: {
      filter: { id: /maplibre-gl\/dist\/maplibre-gl\.mjs/ },
      handler(code) {
        isDone = true;

        return { code: hideFarSide(code), map: null };
      },
    },
    // A new MapLibre may also keep its shader in another file.
    generateBundle() {
      if (!isDone) throw new Error("MapLibre has moved its shader: see scripts/hide-far-side.ts");
    },
  };
}
