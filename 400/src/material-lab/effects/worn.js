// How far anything is worn, and what that does to steel. Shared by the wear of every material with steel in it, so that a
// bare plate and the spot where paint came off one look the same at the same place, and go on getting worse together.
// It goes by one map: under 0 it is on its way, at 0 paint is through, and from there it rises with every further year. So
// it is worst where it began.
export const WORN_MAP = /* wgsl */ `
  // edges first, where hands come. The middle follows late, and even at the very end some is left: one should
  // still see what it was
  fn wornMap(place: Place, amount: f32) -> f32 {
    // their lead builds up: all at once, the paint there was gone before it had been dirty
    let lead = min(place.touched, 1.3) * .98 * smoothstep(.05, .6, amount);
    return (place.wide.x - .5) * .7 + (place.broad.y - .5) * .5 + (place.small.z - .5) * .3 + lead + place.hit.z * .4 -
      1.03 +
      amount * 1.05 + amount * amount * amount * amount * .2;
  }
`
// What it does to steel. Every shader has the map already (../paint.js)
export const WORN_STEEL = /* wgsl */ `
  // first it loses its shine and its brushing, then it turns dark and stained, and at last it is pitted
  fn wornSteel(was: Surface, place: Place, map: f32, marks: vec3f, amount: f32) -> Surface {
    let here = map + (place.grit.x - .5) * .2 + (place.fine.w - .5) * .1;
    let reached = smoothstep(-.4, .12, here);
    // air and damp take the shine off all of it, long before hands have got there. That is only how it looks: it is not bare
    // yet, and holds no more dirt
    let tired = smoothstep(0., .35, amount) * clamp(.95 + .6 * (place.broad.z - .5) + .5 * (place.small.x - .5), 0., 1.);
    let dulled = max(reached, tired);
    let worst = smoothstep(.15, .85, here);
    let old = clamp(.5 + (place.small.y - .5) * .6 + (place.grit.w - .5) * .6 + (place.broad.w - .5) * .8, 0., 1.);
    let pits = smoothstep(.24, .32, (place.grit.z - .5) * .7 + (place.fine.x - .5) * .6 + worst * .14) * worst;
    var now = was;
    now.colour = was.colour * mix(1., mix(.76, .55, old), dulled) * (1. - worst * .2) * (1. - pits * .55);
    now.dull = mix(was.dull, mix(.58, .74, old) + worst * .1, dulled) + pits * .1;
    now.slope = was.slope * (1. - dulled * .5) + marks.xy;
    now.lost = was.lost * (1. - dulled * .5) + .004 * dulled + .01 * pits;
    now.bare = mix(was.bare, 1., reached);
    now.catches = (.1 + .3 * old) * reached + worst * .3;
    // a scratch goes through all of that, down to bright metal
    now.colour = mix(now.colour, was.colour * 1.15, marks.z);
    now.dull = mix(now.dull, .24, marks.z);
    now.lost *= 1. - marks.z * .8;
    now.catches = mix(now.catches, -1., marks.z);
    return now;
  }
`
