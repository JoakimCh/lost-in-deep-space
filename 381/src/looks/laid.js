// A proposal, only seen in the labs: wear that is laid across the ship instead of being baked into pictures that repeat.
// Paint, steel, tread plate and tiles are baked without their large damage. In its place their two spare colour channels
// (all four are grey) hold how easily each spot gives way, and the shader decides with the slow noise it already reads
// where that happens. So no two plates are worn alike, and it costs no memory and no extra read.
// The idea is from the owner's voxel engine, where paint does it. The other eleven pictures are today's.
import { framed } from './common.js'
import { TODAY } from './today.js'

// r how light, g how easily it flakes, b how chalky
const PAINT = /* wgsl */ `
  // chipped, sun-less paint over primer and steel
  let cf = fbm(wb, vec2f(7.), 6) * .42 + fbm(wb + .31, vec2f(26.), 5) * .40 + mid * .18;
  let orange = fbm(uv, vec2f(160.), 2);
  alb = vec3f(.43 * (.93 + .08 * mid) * (.93 + .14 * fine), clamp((cf - .5) * 2.5 + .5, 0., 1.), mid);
  h = .78 + orange * .05 + mid * .05;
  r = .42 + mid * .25;
`
// r how light, g where grease holds
const STEEL = /* wgsl */ `
  // greasy bare steel
  let br = vn(uv * vec2f(6., 700.), vec2f(6., 700.)) * .5 + vn(uv * vec2f(3., 256.), vec2f(3., 256.)) * .5;
  let pit = ss(.16, .05, wor(uv, vec2f(46.), 3.).x) * ss(.5, .6, mid);
  alb = vec3f(.205 * (.7 + .5 * br) * (1. - pit * .6), fbm(wb, vec2f(9.), 6), fine);
  h = .6 + br * .06 - pit * .35 + mid * .1;
  r = .38 + br * .18;
  m = .92;
`
// r how light, g where grime holds, b the raised part
const TREAD = /* wgsl */ `
  // lozenge tread plate
  let n = 12.;
  let p = uv * n;
  let c = floor(p);
  let f = fract(p) - .5;
  let s = select(-1., 1., (i32(c.x) + i32(c.y)) % 2 == 0);
  let q = vec2f(f.x + s * f.y, f.x - s * f.y) * .7071;
  let d = length(vec2f(q.x / .56, q.y / .15));
  let bump = ss(1., .72, d);
  alb = vec3f(mix(.165, .22, bump) * (.92 + .16 * fine), mid, bump);
  h = .35 + bump * .46 + mid * .1 + fine * .04;
  r = .55 - bump * .08;
  m = .85;
`
// r how light, joints too, g where dirt holds, b hair cracks
const TILE = /* wgsl */ `
  // ceramic tile
  let n = 8.;
  let p = uv * n;
  let c = floor(p);
  let f = abs(fract(p) - .5) * 2.;
  let e = max(f.x, f.y);
  let gr = ss(.93, .965, e);
  let k = h1(c + 3.);
  let crack = ss(.03, .0, abs(wor(wb, vec2f(5.), 2.).y - wor(wb, vec2f(5.), 2.).x)) * step(.55, h1(c + 9.));
  alb = vec3f(mix(.57 * (.88 + .16 * h1(c)), .08, gr), fbm(wb, vec2f(6.), 6), crack);
  h = mix(.8 + (k - .5) * .08, .45, gr) - ss(.8, 1., e) * .06;
  r = mix(.13, .9, gr);
`

export const LAID = {
  name: 'New: laid across the ship',
  says:
    'Paint, steel, tread plate and tiles are baked without damage. Slow noise and the state of the place decide where they are worn.',
  paints: Object.assign([...TODAY.paints], { 0: PAINT, 1: STEEL, 3: TREAD, 10: TILE }),
  look: framed({
    // what the pictures hold now is told apart before anything else looks at the colour
    read: /* wgsl */ `
    let painted = textureSampleGrad(A, As, suv, layer, gx, gy);
    var a = h4(painted);
    let laid = id == 0 || id == 1 || id == 3 || id == 10; // these four keep their wear apart
    if (laid) { a = h4(a.r, a.r * select(hf(1.), hf(1.02), id == 10), a.r * select(hf(.95), hf(.97), id == 10), a.a); }
    `,
    // nothing is baked any more that somebody would have to paint over
    mended: /* wgsl */ `
    if (id == 0) {
      let even = smoothstep(.3, .75, clean);
      nt *= 1. - even * .88;
      h = mix(h, .8, even);
    }
    `,
    // Slow noise stays in 32 bits: with 16 the steps between neighbouring dots are too coarse and the edges turn to fur.
    // The slopes are taken outside the branches, where the chip knows them
    noise: /* wgsl */ `
    let slow1 = textureSampleLevel(N3, Vs, ap * .055, 0.);
    let slow2 = textureSampleLevel(N3, Vs, ap * .27, 0.);
    let n1 = h4(slow1);
    let n2 = h4(slow2);
    // over 0 the paint is off. A place decides how much, the picture decides the shape
    let flake = (painted.g - .5) * .55 + (slow1.y - .5) * .62 + (slow2.z - .5) * .34 + min(f32(filth), 1.4) * .15 +
      (fld.y - .5) * .12 - .30 - smoothstep(.3, .75, f32(clean)) * .24;
    let flakeX = dpdx(flake);
    let flakeY = dpdy(flake);
    `,
    worn: /* wgsl */ `
    if (laid) {
      // 0 left alone, 1 where hands, feet and trolleys go
      let used = smoothstep(.46, .66, n1.x * .55 + n2.w * .45 + (h - .6) * .25 + min(filth, 1.2) * .05);
      let holds = h2(painted.gb);
      if (id == 0) {
        alb *= mix(h3(1.), h3(1.13, 1.12, 1.09), used * (.6 + .8 * holds.y)) * (.92 + .16 * n1.w); // faded and chalky
        rough = min(rough + used * .13, 1.);
        let width = max(abs(flakeX) + abs(flakeY), .010);
        let off = hf(smoothstep(-width, width, flake));
        if (off > .004) {
          // rusty where the paint ends, primer next to it, dull steel further in
          let inner = hf(clamp(flake * 11., 0., 1.));
          let bare = mix(h3(.115, .052, .024), mix(h3(.17, .095, .062), h3(.150, .142, .132),
            smoothstep(.25, .7, inner + (n3.y - .5) * .5)), smoothstep(.05, .35, inner));
          alb = mix(alb, bare * (.7 + .6 * n3.w), off);
          rough = mix(rough, .56, off);
          metal = off * inner * .45;
          h = mix(h, .48, off);
          // the rim of the paint stands up a little
          let det = ux.x * uy.y - ux.y * uy.x;
          let slope = vec2f(flakeX * uy.y - flakeY * ux.y, flakeY * ux.x - flakeX * uy.x) * sign(det);
          let rim = 4. * f32(off * (1. - off)) * clamp(.03 / width, 0., 1.);
          nt = nt * (1. - off * .4) - h2(slope / (length(slope) + abs(det) * .8 + 1e-12) * rim * .5);
        }
      } else if (id == 1) {
        let stainless = smoothstep(.85, 1.15, min(ch.r, ch.b));
        let grease = smoothstep(.0, .22, (holds.x - .5) * .8 + (n1.y - .5) * .7 + (n2.z - .5) * .35 +
          min(filth, 1.4) * .22 - .08) * (1. - stainless * .85);
        alb *= mix(1., 1.28, used * (1. - grease));
        rough = mix(rough - used * .08, .28 + holds.y * .3, grease);
        alb = mix(alb, h3(.055, .047, .038) * ch.rgb, grease * .8);
        metal = mix(metal, .35, grease);
      } else if (id == 3) {
        let grime = smoothstep(.0, .25, (holds.x - .5) * .9 + (n1.y - .5) * .5 + min(filth, 1.4) * .25 - .06) *
          (1. - holds.y * .8);
        alb *= mix(1., 1.6, holds.y * used); // walked bright, only on what stands out
        rough = mix(rough, .3, holds.y * used) + grime * .3;
        alb = mix(alb, h3(.05, .04, .03) * ch.rgb, grime * .85);
        metal *= 1. - grime * .85;
      } else {
        let dirt = smoothstep(.0, .3, (holds.x - .5) * .8 + (n1.y - .5) * .6 + (n2.z - .5) * .3 +
          min(filth, 1.4) * .26 - .12);
        let crack = holds.y * smoothstep(.5, .6, n1.x * .6 + n2.y * .4 + min(filth, 1.) * .06);
        alb = mix(alb, h3(.25, .19, .10) * ch.rgb, dirt * .55);
        alb = mix(alb, h3(.10, .08, .055) * ch.rgb, crack * .8);
        rough = clamp(rough + dirt * .4, 0., .95);
        h -= crack * .17;
      }
    }
    `
  })
}
