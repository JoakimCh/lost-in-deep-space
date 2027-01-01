// Wallpaper on plaster, in lengths of 53 cm. It fades, water leaves brown rims on it, mould comes through, and in the end it
// tears off and hangs in rags. What is on it is worked out for every dot, and so it is sharp from any distance.
// What a file like this consists of: metal.js
import { DIRT } from '../effects/dirt.js'
import { MOSS } from '../effects/moss.js'
import { MORTAR } from './mortar.js'

const SIZE = .5

const WEAR = {
  name: 'wear',
  words: 'Worn',
  code: /* wgsl */ `
  fn wear(was: Surface, place: Place, amount: f32) -> Surface {
    let map = wornMap(place, amount);
    let light = lightOf(was.colour);
    let faded = smoothstep(.0, .9, amount + (place.wide.w - .5) * .6);
    // Water came through and dried: pale brown inside, and a dark rim where it stopped. Twice, one within the other
    let soaked = (place.wide.y - .5) * 1.2 + (place.broad.x - .5) * .5 + (place.runs.x - .5) * .5 + (place.small.y - .5) * .16 + amount * .55 - .42;
    let stain = smoothstep(.0, .03, soaked);
    let rim = exp(-abs(soaked - .01) / .014) + .6 * exp(-abs(soaked - .16) / .02);
    // mould, in crowds of black specks, and only in what has been wet
    let crowd = smoothstep(.1, .5, soaked + (place.broad.z - .5) * .9) * smoothstep(.25, .7, amount);
    let mould = smoothstep(.52, .66, place.grit.x * .45 + place.fine.z * .3 + place.small.w * .25 + crowd * .2) * crowd;

    // It tears in long rags, and first along the seams between two lengths
    let broken = map * .55 - .13 + (place.wide.z - .5) * 1.1 + (place.runs.y - .5) * .45 + (place.small.x - .5) * .2 + (place.grit.z - .5) * .07 +
      exp(-seamOff / .035) * .16;
    let edge = edgeOf(broken, place, 1.2);

    var now = was;
    now.colour = mix(was.colour, mix(was.colour, vec3f(light) * vec3f(1.1, 1., .82), .55) * 1.05, faded);
    now.colour *= mix(vec3f(1.), vec3f(.84, .71, .5), clamp(stain * .55 + rim * .5, 0., 1.));
    now.colour = mix(now.colour, vec3f(.014, .015, .012), mould * .88);
    // beside a tear the paper has come loose and stands off the wall a little. Torn, its edge is white
    let loose = exp(min(edge.inside, 0.) / .014);
    now.slope = was.slope * (1. + faded) - edge.into * loose * .55;
    now.catches = max(max(faded * .2, mould * .4), loose * .4);
    let torn = covered(edge.inside + .0035 * (.3 + 1.4 * place.grit.y), place);
    now.colour = mix(now.colour, vec3f(.5, .46, .37) * (.75 + .4 * place.fine.x), torn);
    now.dull = mix(now.dull, .95, torn);
    if (edge.gone > 0.) {
      var wall = beneath(place);
      // glue and the thinnest layer of the paper still stick to it in places
      let left = smoothstep(.5, .6, place.small.z * .6 + place.broad.w * .4);
      wall.colour = mix(wall.colour, vec3f(.42, .37, .28) * (.8 + .3 * place.grit.w), left * .6);
      wall.colour *= mix(vec3f(1.), vec3f(.8, .68, .5), stain * .6) * (1. - .5 * exp(-max(edge.inside, 0.) / .007));
      wall.colour = mix(wall.colour, vec3f(.02, .021, .017), mould * .7);
      wall.slope *= 1. - left * .6;
      now = instead(now, wall, edge.gone);
    }
    return now;
  }
`
}

export const WALLPAPER = {
  key: 'wallpaper',
  name: 'Wallpaper',
  size: SIZE,
  settings: {
    printed: { words: 'Printed with', choices: ['Leaves', 'Stripes', 'Squares', 'Nothing'], value: 0 },
    colour: { words: 'Colour',
      colours: { cream: [.5, .44, .31], green: [.13, .2, .14], red: [.24, .045, .04], blue: [.11, .17, .23],
        ochre: [.45, .28, .08] } },
    second: { words: 'What is printed on it',
      colours: { sage: [.2, .27, .17], gold: [.4, .28, .1], cream: [.5, .45, .33], rust: [.35, .11, .04],
        night: [.05, .075, .1] } },
    dull: { words: 'Dull', from: .3, to: 1, value: .82 }
  },
  under: { material: MORTAR, look: { colour: [.43, .4, .34], dull: .95 } },
  own: [WEAR],
  ages: { moss: .8 },
  effects: [{ effect: DIRT, hold: .8, by: 'wear' }, { effect: MOSS, hold: 1.24 }],
  pattern: /* wgsl */ `
  // paper over a wall that is not quite even, with a fine tooth
  fn wallpaperPattern(uv: vec2f, wide: vec2f) -> Pattern {
    let broad = grain(uv, vec2f(6.), wide);
    let waves = grain(uv + .37, vec2f(29.), wide);
    let tooth = grain(uv + .71, vec2f(360.), wide);
    return Pattern(.5 + broad.height * .2 + waves.height * .2 + tooth.height * .5,
      broad.slope * .012 + waves.slope * .014 + tooth.slope * .05, broad.lost * .0001 + waves.lost * .0002 + tooth.lost * .0025);
  }
`,
  surface: /* wgsl */ `
  var<private> seamOff: f32; // how far the nearest seam between two lengths is, in metres
  // one pointed leaf. way: where it points, 1 long
  fn leaf(away: vec2f, way: vec2f, long: f32, place: Place) -> f32 {
    let q = vec2f(dot(away, way), dot(away, vec2f(-way.y, way.x)));
    let far = q.x / long;
    let wide = long * .36 * (1. - far * far) * (1.15 - .35 * far);
    return covered(wide - abs(q.y), place) * step(abs(far), 1.) * (1. - .75 * lineOf(abs(q.y), .0005, place) * step(far, .6));
  }
  fn leaves(at: vec2f, place: Place) -> f32 {
    let column = floor(at.x / .13);
    let y = at.y / .26 + (column % 2.) * .5;
    let x = at.x - (column + .5) * .13;
    let up = fract(y) * .26;
    let bend = 6.2832 / .26;
    var ink = lineOf(abs(x - .017 * sin(up * bend)), .0016, place);
    for (var i = 0; i < 6; i++) {
      let side = f32(i % 2) * 2. - 1.;
      let root = (f32(i) + .5) * .26 / 6.;
      var away = vec2f(x - .017 * sin(root * bend), up - root);
      away.y -= round(away.y / .26) * .26;
      let way = normalize(vec2f(side, .75));
      ink = max(ink, leaf(away - way * .029, way, .027, place));
      // a berry on a short stalk on the other side
      let berry = away - vec2f(-side * .022, .012);
      ink = max(ink, covered(.0046 - length(berry), place) * step(f32(i % 3), .5));
    }
    return ink;
  }
  fn stripes(at: vec2f, place: Place) -> f32 {
    let x = fract(at.x / .106) * .106;
    return max(max(covered(.02 - abs(x - .03), place), lineOf(abs(x - .068), .0013, place)), lineOf(abs(x - .088), .0013, place));
  }
  // rounded squares, one in the other
  fn squares(at: vec2f, place: Place) -> f32 {
    let p = abs(fract(at / .132) - .5) * .132;
    let past = max(p - .03, vec2f(0.));
    let far = length(past) + min(max(p.x, p.y) - .03, 0.);
    return max(covered(.0055 - abs(far - .0205), place), covered(-.007 - far, place));
  }
  fn wallpaperSurface(relief: Pattern, look: WallpaperLook, place: Place) -> Surface {
    let at = place.uv * ${SIZE};
    let length1 = at.x / .53;
    seamOff = abs(fract(length1) - .5) * -.53 + .265;
    // the next length was never hung quite level with this one
    let hung = at + vec2f(0., (chance(vec2f(floor(length1), 7.)) - .5) * .004);
    var ink = 0.;
    if (look.printed < .5) { ink = leaves(hung, place); }
    else if (look.printed < 1.5) { ink = stripes(hung, place); }
    else if (look.printed < 2.5) { ink = squares(hung, place); }
    let seam = lineOf(seamOff, .0003, place);
    var made: Surface;
    made.colour = mix(look.colour.rgb, look.second.rgb, ink * .92) * (.9 + .2 * relief.height) * (1. - seam * .5);
    made.dull = look.dull - ink * .08;
    made.height = relief.height;
    made.slope = relief.slope;
    made.lost = relief.lost;
    made.catches = seam * .6;
    return made;
  }
`
}
