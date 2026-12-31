// A proposal, only seen in the texture lab: wear that is laid across the ship instead of being baked into pictures that
// repeat. Paint, steel, tread plate and tiles are baked without their large damage. In its place their two spare colour
// channels (all four are grey) hold how easily each spot gives way, and the shader decides with the slow noise it
// already reads where that happens. So no two plates are worn alike, and it costs no memory and no extra read.
// The idea is from the owner's voxel engine, where paint does it. Every change is a piece of the present shader and what
// takes its place. If the present one is changed so that a piece is gone, the lab says so.
import { swap } from './swap.js'

const BAKE = [
  // ---- paint: r how light, g how easily it flakes, b how chalky
  [
    `      let cf = fbm(wb, vec2f(7.), 6) * .42 + fbm(wb + .31, vec2f(26.), 5) * .40 + mid * .18;
      let chip = ss(.592, .612, cf + ss(.93, 1., vn(uv * vec2f(200., 6.), vec2f(200., 6.))) * .02);
      let prim = ss(.566, .592, cf);
      let scr = ss(.965, .99, vn(uv * vec2f(9., 420.) + vec2f(0., mid * 3.), vec2f(9., 420.))) * ss(.45, .6, big);`,
    `      let cf = fbm(wb, vec2f(7.), 6) * .42 + fbm(wb + .31, vec2f(26.), 5) * .40 + mid * .18;`
  ],
  [
    `      alb = vec3f(.43, .43, .40) * (.82 + .3 * big) * (.93 + .14 * fine);
      alb = mix(alb, vec3f(.30, .17, .11), prim * .8);
      alb = mix(alb, vec3f(.25, .22, .195), chip);
      alb = mix(alb, vec3f(.3), scr * .5);
      h = .78 + orange * .05 + mid * .05 - prim * .16 - chip * .30 - scr * .12;
      r = mix(.42 + mid * .25, .5, chip);
      m = chip * .5;`,
    `      alb = vec3f(.43 * (.93 + .08 * mid) * (.93 + .14 * fine), clamp((cf - .5) * 2.5 + .5, 0., 1.), mid);
      h = .78 + orange * .05 + mid * .05;
      r = .42 + mid * .25;`
  ],
  // ---- steel: r how light, g where grease holds
  [
    `      alb = vec3f(.21, .205, .20) * (.7 + .5 * br);
      alb = mix(alb, vec3f(.055, .047, .038), gr * .8);
      alb *= 1. - pit * .6;
      h = .6 + br * .06 - pit * .35 - dent * .2 + mid * .1;
      r = mix(.38 + br * .18, .28 + fine * .3, gr);
      m = mix(.92, .35, gr);`,
    `      alb = vec3f(.205 * (.7 + .5 * br) * (1. - pit * .6), fbm(wb, vec2f(9.), 6), fine);
      h = .6 + br * .06 - pit * .35 + mid * .1;
      r = .38 + br * .18;
      m = .92;`
  ],
  [
    `      let gr = ss(.42, .72, fbm(wb, vec2f(5.), 6));
      let pit = ss(.16, .05, wor(uv, vec2f(46.), 3.).x) * ss(.5, .6, mid);
      let dent = ss(.34, .0, wor(uv, vec2f(5.), 9.).x);`,
    `      let pit = ss(.16, .05, wor(uv, vec2f(46.), 3.).x) * ss(.5, .6, mid);`
  ],
  // ---- tread plate: r how light, g where grime holds, b the raised part
  [
    `      let wear = ss(.35, .7, big);
      let gr = ss(.4, .65, mid) * (1. - bump * .8);
      alb = mix(vec3f(.17, .165, .155), vec3f(.34, .33, .31), bump * (.35 + .65 * wear));
      alb = mix(alb, vec3f(.05, .04, .03), gr * .85);
      h = .35 + bump * (.5 - wear * .12) + mid * .1 + fine * .04;
      r = mix(.55, .3, bump * wear) + gr * .3;
      m = .85 * (1. - gr * .85);`,
    `      alb = vec3f(mix(.165, .22, bump) * (.92 + .16 * fine), mid, bump);
      h = .35 + bump * .46 + mid * .1 + fine * .04;
      r = .55 - bump * .08;
      m = .85;`
  ],
  // ---- tiles: r how light, joints too, g where dirt holds, b hair cracks
  [
    `      let dirt = ss(.45, .75, fbm(wb, vec2f(6.), 6));
      alb = vec3f(.56, .58, .55) * (.88 + .16 * h1(c));
      alb = mix(alb, vec3f(.25, .19, .10), dirt * .55);
      alb = mix(alb, vec3f(.10, .08, .055), max(gr, crack * .8));
      alb = mix(alb, vec3f(.20, .18, .15) * (.6 + mid * .7), gone);
      h = mix(.8 + (k - .5) * .08, .45, max(gr, crack * .5)) - gone * (.4 - mid * .2) - ss(.8, 1., e) * .06;
      r = mix(.13 + dirt * .4, .9, max(gr, gone));`,
    `      alb = vec3f(mix(.57 * (.88 + .16 * h1(c)), .08, gr), fbm(wb, vec2f(6.), 6), crack);
      h = mix(.8 + (k - .5) * .08, .45, gr) - ss(.8, 1., e) * .06;
      r = mix(.13, .9, gr);`
  ],
  [
    `      let gone = 0.;
      let crack`,
    `      let crack`
  ]
]

// what the pictures hold now is told apart before anything else looks at the colour
const READ = [
  `    var a = h4(textureSampleGrad(A, As, suv, layer, gx, gy));`,
  `    let painted = textureSampleGrad(A, As, suv, layer, gx, gy);
    var a = h4(painted);
    let laid = id == 0 || id == 1 || id == 3 || id == 10; // these four keep their wear apart
    if (laid) { a = h4(a.r, a.r * select(1., 1.02, id == 10), a.r * select(.95, .97, id == 10), a.a); }`
]

// where someone still paints over the chips: nothing is baked any more that would have to be painted over
const PAINTED_OVER = [
  `    if (id == 0) {
      let bare = smoothstep(.75, .64, h) * smoothstep(filth - .09, filth + .09,
        h4(textureSampleLevel(N3, Vs, ap * .13, 0.)).z);
      h = mix(h, .8, bare);
      nt *= 1. - bare * .75;
      alb = mix(alb, h3(.40, .41, .38) * ch.rgb, bare);
      metal *= 1. - bare;
      rough = mix(rough, .42, bare);
      let even = smoothstep(.3, .75, clean);
      nt *= 1. - even * .88;
      h = mix(h, .8, even);
    }`,
  `    if (id == 0) {
      let even = smoothstep(.3, .75, clean);
      nt *= 1. - even * .88;
      h = mix(h, .8, even);
    }`
]

// Slow noise stays in 32 bits: with 16 the steps between neighbouring dots are too coarse and the edges turn to fur. The
// slopes are taken outside the branches, where the chip knows them
const NOISE = [
  `    let n1 = h4(textureSampleLevel(N3, Vs, ap * .055, 0.));
    let n2 = h4(textureSampleLevel(N3, Vs, ap * .27, 0.));`,
  `    let slow1 = textureSampleLevel(N3, Vs, ap * .055, 0.);
    let slow2 = textureSampleLevel(N3, Vs, ap * .27, 0.);
    let n1 = h4(slow1);
    let n2 = h4(slow2);
    // over 0 the paint is off. A place decides how much, the picture decides the shape
    let flake = (painted.g - .5) * .55 + (slow1.y - .5) * .62 + (slow2.z - .5) * .34 + min(f32(filth), 1.4) * .15 +
      (fld.y - .5) * .12 - .30 - smoothstep(.3, .75, f32(clean)) * .24;
    let flakeX = dpdx(flake);
    let flakeY = dpdy(flake);`
]

const WEAR = [
  `    // the ship's own white housings: they age with the room they stand in, by the same rules as walls`,
  `    if (laid) {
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
    // the ship's own white housings: they age with the room they stand in, by the same rules as walls`
]

export const LAID = { name: 'New: laid across the ship',
  says:
    'Paint, steel, tread plate and tiles are baked without damage. Slow noise and the state of the place decide where they are worn.',
  bake: code => swap(code, BAKE), draw: code => swap(code, [READ, PAINTED_OVER, NOISE, WEAR]) }
