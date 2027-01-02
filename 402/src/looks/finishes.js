// The materials of the lab (src/material-lab) in the game: which of them every kind of surface gets, and how what a room
// says about itself (colour, dirt, rust, growth) becomes their settings. Used when the setting `made` in render/gfx.js
// says so. How they are drawn: render/finished.js
//
// A finish is one shader. picks: what is fixed in it. look: WGSL that fills in the rest for each surface, from
//   tint      the colour the builder gave it, 1 is the material's usual one
//   variant   its number, as in ship/geo.js
//   given     the settings: given.look with the material's own, given.wear, given.damp, given.moss (0 to 1)
// The amounts are filled in before that, so a finish can add to them
import { METAL } from '../material-lab/materials/metal.js'
import { PAINT } from '../material-lab/materials/paint.js'
import { PLASTIC } from '../material-lab/materials/plastic.js'
import { RUBBER } from '../material-lab/materials/rubber.js'
import { TILES } from '../material-lab/materials/tiles.js'
import { WOOD } from '../material-lab/materials/wood.js'
import { WALLPAPER } from '../material-lab/materials/wallpaper.js'
import { CARPET } from '../material-lab/materials/carpet.js'
import { CLOTH } from '../material-lab/materials/cloth.js'
import { EARTH } from '../material-lab/materials/earth.js'
import { BARK } from '../material-lab/materials/bark.js'
import { BIOMASS } from '../material-lab/materials/biomass.js'
import { paintCode, settingsCode, startOf } from '../material-lab/paint.js'
import { TILED } from '../ship/geo.js'
import { PUDDLES } from './common.js'

const colour = (name, sum) => `given.look.${name} = vec4f(min(${sum}, vec3f(.8)), 1.);`

// which metal it is, can only be told from its colour: yellow is brass, red copper, and bright stainless
const STEEL = /* wgsl */ `
  let most = max(tint.r, max(tint.g, tint.b));
  let warm = tint.r > tint.b * 1.5;
  let copper = warm && tint.g < tint.r * .68;
  let bright = min(tint.r, tint.b) > .95;
  given.look.kind = select(select(0., 1., bright), select(4., 5., copper), warm);
  let plain = select(vec3f(.56, .55, .53), vec3f(.66, .65, .63), bright) * mix(vec3f(1.), tint, .75);
  given.look.colour = vec4f(min(select(plain, select(vec3f(.72, .5, .2), vec3f(.75, .36, .22), copper) * min(most, 1.), warm),
    vec3f(.75)), 1.);
  if (rusted) {
    given.look.kind = 0.;
    given.look.colour = vec4f(.5, .49, .47, 1.);
    given.damp = max(given.damp, .85);
    given.wear = max(given.wear, .5);
  }
`
const DECK = colour('colour', 'vec3f(.5, .49, .47) * mix(vec3f(1.), tint, .6)')

// in the order of FINISHED in ship/geo.js
export const LAB_FINISHES = {
  panel: { material: PAINT, look: `${colour('colour', 'tint * vec3f(.43, .42, .39)')} given.look.dull = .52;
      // it comes off sooner than other things wear: half worn, a wall has bare spots
      given.wear += smoothstep(.15, .4, given.wear) * (1. - given.wear) * .3;
      given.damp = max(given.damp, given.wear * .6); // steel that lies open rusts a little in the driest room` },
  steel: { material: METAL, picks: { plate: 0 }, look: STEEL },
  tread: { material: METAL, picks: { kind: 0, plate: 1 }, look: DECK },
  grate: { material: METAL, picks: { kind: 0, plate: 2 }, look: DECK },
  rubber: { material: RUBBER, picks: { relief: 0 }, look: colour('colour', 'tint * .05') },
  earth: { material: EARTH,
    look: `${colour('colour', 'tint * vec3f(.09, .062, .04)')} if (mossy) { given.moss = 1.; }` },
  flesh: { material: BIOMASS, look: colour('colour', 'tint * vec3f(.27, .105, .07)') },
  bark: { material: BARK, look: colour('colour', 'tint * vec3f(.13, .09, .058)') },
  cloth: { material: CLOTH, look: colour('colour', 'tint * vec3f(.27, .255, .22)') },
  tiles: { material: TILES, picks: { laid: 0, turned: 0 }, // plain, by turns, a dark one now and then, and small crosses, which the lab does not have
    look: `${colour('colour', 'tint * vec3f(.5, .51, .48)')} ${
      colour('second', 'tint * vec3f(.15, .158, .158)')
    } given.look.mixed = select(select(3., 1., variant == 1), 0., variant == 0); given.look.width = select(${TILED}, ${
      TILED * 2
    }, variant == 1);` },
  // white housings of the ship and other hard shells. Glazed china shines more
  shell: { material: PLASTIC,
    look: `${colour('colour', 'tint * .46')} given.look.dull = select(.34, .16, variant < 2);` },
  timber: { material: WOOD, picks: { upright: 1 }, look: colour('colour', 'tint * vec3f(.215, .145, .092)') },
  wallpaper: { material: WALLPAPER,
    look: `${colour('colour', 'tint * .42')} ${
      colour('second', 'select(tint * .74 + .025, tint * .18, variant > 3)')
    } given.look.printed = f32(variant % 4);
      if (variant > 7) { given.wear *= .6; } // plaster has nothing to peel off` },
  carpet: { material: CARPET, picks: { woven: 1 },
    look: `${colour('colour', 'tint * vec3f(.24, .232, .216)')} ${colour('second', 'tint * .4 + .03')}` }
}

// Where hands and feet come, and where dirt stays. face: where on its flat face this dot lies, and half the size of that
const TOUCHED = /* wgsl */ `
  fn lived(place: ptr<function, Place>, face: vec4f, open: f32) {
    let above = fract((*place).at.y / 4.5) * 4.5; // the deck below it
    let upright = 1. - abs((*place).normal.y);
    let hands = exp(-pow((above - 1.05) / .42, 2.)) * upright;
    let low = smoothstep(.5, 0., above) * upright;
    var touched = .22 * hands;
    var sheltered = .45 * low + .6 * (1. - open);
    let half = min(face.z, face.w);
    if (half > .001) {
      let gap = face.zw - abs(face.xy);
      let inside = max(min(gap.x, gap.y), 0.);
      // an edge of something small sticks out, one of a whole wall lies in the corner of the room
      let sticks = smoothstep(1.3, .5, half);
      let sharp = exp(-inside / .01);
      touched += sharp * sticks * (.35 + .65 * hands + .3 * low);
      sheltered += exp(-inside / .05) * (1. - sticks) * .9;
      // a floor is walked on in the middle
      let floor = step(.7, (*place).normal.y) * smoothstep(.3, .1, above);
      touched += .5 * floor * smoothstep(.15, .9, inside);
    }
    (*place).touched = touched;
    (*place).sheltered = sheltered;
  }
`

// What a finish needs in front of uber(). layers: where the relief of each material lies in the picture of them all
export const finishCode = ({ material, picks = {} }, layers) =>
  [settingsCode(material), paintCode(material, picks, layers), TOUCHED].join('\n')

// A look as in common.js, for uber() in render/lib.js
export const lookOf = ({ material, look }) => bare => /* wgsl */ `
    let flesh = dirt < -.02;
    let variant = i32(ex + .5);
    let tint = col.rgb;
    let rusted = id == 2;
    let mossy = id == 6;
    var given = ${startOf(material)};
    given.wear = 1. - exp(-1.05 * f32(filth));
    // what rusts says how rusty it is, and where comes from the field. Everything else says how damp it is
    given.damp = select(mat.y * (.75 + .6 * smoothstep(.25, .7, fld.y)), mat.y * smoothstep(.2, .75, fld.y) * 2.2,
      id < 5 || id == 15);
    given.damp = clamp(given.damp, 0., 1.);
    given.moss = clamp(mat.z * (smoothstep(.3, .68, fld.x) * 1.4 + max(mat.z - .5, 0.) * 1.8), 0., 1.);
    ${look}
    var place: Place;
    place.at = ap;
    place.normal = N0;
    place.uv = uv / ${material.size};
    place.dx = ux / ${material.size};
    place.dy = uy / ${material.size};
    place.reach = max(length(ux), length(uy));
    place.blur = max(place.reach, .0002);
    place.living = select(0., 1., flesh);
    lived(&place, face, select(col.a, 1., col.a < .35));
    if (mossy) { // nothing but moss
      place.sheltered = 1.6;
      place.touched = 0.;
    }
    let made = paint(place, given);
    // which way u and v fall on the surface
    let pyn = cross(py, N0);
    let pxn = cross(N0, px);
    var T = pyn * ux.x + pxn * uy.x;
    var Bt = pyn * ux.y + pxn * uy.y;
    let im = inverseSqrt(max(max(dot(T, T), dot(Bt, Bt)), 1e-20));
    T *= im;
    Bt *= im;
    var alb = h3(made.colour);
    // unevenness too fine to be seen scatters the light instead
    var rough = hf(sqrt(min(sqrt(pow(max(made.dull * made.dull, .006), 2.) + made.lost), 1.)));
    var metal = hf(made.metal);
    var h = hf(made.height);
    var nt = h2(made.slope / sqrt(1. + dot(made.slope, made.slope)));
    if (id == 9 && variant == 3) { trans = .6; } // one layer of cloth on a line: light comes through
    let gm = hf(0.);
    let bk = id != 15;
    let wet = hf(smoothstep(.42, .66, fld.z)) * min(filth * 1.1, 1.25);
    let side = 1. - abs(hf(N0.y));
    // where nothing is wet they stay as they are, and no water comes of it
    var n1 = h4(.5);
    var n2 = h4(.5);
    var str = h4(0.);
    if (wet > .01 || col.a < .35) {
      n1 = h4(textureSampleLevel(N3, Vs, ap * .055, 0.));
      n2 = h4(textureSampleLevel(N3, Vs, ap * .27, 0.));
      str = ${bare ? 'n1' : 'h4(textureSampleLevel(N3, Vs, vec3f(ap.x * .32, ap.y * .012, ap.z * .32), 0.))'};
    }
    ${PUDDLES}
`
