// The look the game has: large damage is baked into the pictures.
// A look says everything about how materials are painted, so another can take its place (renderer.js), and the texture
// lab can switch between them:
//   name, says   for the lab
//   paints       what is baked, one piece of WGSL for each of the 15 pictures (render/bake.js). Given: uv, sz, the noises
//                big, mid, fine, and wb, a crooked uv. To fill in: alb, h (height), r (dull), m (metal)
//   look         (full, bare) => WGSL: one dot of the finished surface (common.js)
import { framed } from './common.js'

const PAINT = /* wgsl */ `
  // chipped, sun-less paint over primer and steel
  let cf = fbm(wb, vec2f(7.), 6) * .42 + fbm(wb + .31, vec2f(26.), 5) * .40 + mid * .18;
  let chip = ss(.592, .612, cf + ss(.93, 1., vn(uv * vec2f(200., 6.), vec2f(200., 6.))) * .02);
  let prim = ss(.566, .592, cf);
  let scr = ss(.965, .99, vn(uv * vec2f(9., 420.) + vec2f(0., mid * 3.), vec2f(9., 420.))) * ss(.45, .6, big);
  let orange = fbm(uv, vec2f(160.), 2);
  alb = vec3f(.43, .43, .40) * (.82 + .3 * big) * (.93 + .14 * fine);
  alb = mix(alb, vec3f(.30, .17, .11), prim * .8);
  alb = mix(alb, vec3f(.25, .22, .195), chip);
  alb = mix(alb, vec3f(.3), scr * .5);
  h = .78 + orange * .05 + mid * .05 - prim * .16 - chip * .30 - scr * .12;
  r = mix(.42 + mid * .25, .5, chip);
  m = chip * .5;
`
const STEEL = /* wgsl */ `
  // greasy bare steel
  let br = vn(uv * vec2f(6., 700.), vec2f(6., 700.)) * .5 + vn(uv * vec2f(3., 256.), vec2f(3., 256.)) * .5;
  let gr = ss(.42, .72, fbm(wb, vec2f(5.), 6));
  let pit = ss(.16, .05, wor(uv, vec2f(46.), 3.).x) * ss(.5, .6, mid);
  let dent = ss(.34, .0, wor(uv, vec2f(5.), 9.).x);
  alb = vec3f(.21, .205, .20) * (.7 + .5 * br);
  alb = mix(alb, vec3f(.055, .047, .038), gr * .8);
  alb *= 1. - pit * .6;
  h = .6 + br * .06 - pit * .35 - dent * .2 + mid * .1;
  r = mix(.38 + br * .18, .28 + fine * .3, gr);
  m = mix(.92, .35, gr);
`
const RUST = /* wgsl */ `
  // rust
  let f1 = fbm(wb, vec2f(9.), 7);
  let fl = wor(wb, vec2f(14.), 1.);
  let scale = ss(.02, .2, fl.y - fl.x);
  let blis = ss(.5, .1, wor(uv, vec2f(38.), 4.).x);
  alb = mix(vec3f(.085, .035, .02), vec3f(.33, .135, .045), f1);
  alb = mix(alb, vec3f(.50, .235, .07), ss(.55, .8, mid) * .7);
  alb = mix(alb, vec3f(.045, .025, .02), ss(.62, .4, big) * .6);
  alb *= .75 + fine * .5;
  h = f1 * .55 + scale * fl.z * .22 + blis * .16 + fine * .1;
  r = .88 + fine * .1;
  m = .05;
`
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
  let wear = ss(.35, .7, big);
  let gr = ss(.4, .65, mid) * (1. - bump * .8);
  alb = mix(vec3f(.17, .165, .155), vec3f(.34, .33, .31), bump * (.35 + .65 * wear));
  alb = mix(alb, vec3f(.05, .04, .03), gr * .85);
  h = .35 + bump * (.5 - wear * .12) + mid * .1 + fine * .04;
  r = mix(.55, .3, bump * wear) + gr * .3;
  m = .85 * (1. - gr * .85);
`
const GRATE = /* wgsl */ `
  // bar grating over a dark crawlspace
  let n = 26.;
  let bx = abs(fract(uv.x * n) - .5) * 2.;
  let by = abs(fract(uv.y * 6.5 * 2.) - .5) * 2.;
  let bar = max(ss(.60, .72, bx), ss(.86, .90, by));
  let k = fbm(uv, vec2f(8.), 5);
  let gunk = ss(.6, .66, fbm(wb, vec2f(6.), 6));
  alb = mix(vec3f(.006, .005, .004), mix(vec3f(.22, .21, .20), vec3f(.10, .06, .035), ss(.4, .6, k)), bar);
  alb = mix(alb, vec3f(.05, .042, .03), gunk);
  h = mix(mix(0., .85 + fine * .1, bar), .6 + mid * .2, gunk);
  r = mix(.95, .45 + k * .3, bar);
  m = bar * .7 * (1. - gunk);
`
const RUBBER = /* wgsl */ `
  let sc = ss(.93, .99, vn(uv * vec2f(5., 300.), vec2f(5., 300.)));
  alb = vec3f(.035) * (.7 + mid * .7) + ss(.55, .75, big) * vec3f(.05, .045, .035) + sc * .04;
  h = .6 + fine * .1 + mid * .1 - sc * .2;
  r = .55 + big * .3;
`
const MOSS = /* wgsl */ `
  // moss: cushions of cushions
  let w1 = wor(wb, vec2f(7.), 1.);
  let w2 = wor(uv + fine * .01, vec2f(34.), 2.);
  let w3 = wor(uv, vec2f(120.), 3.);
  let c1 = 1. - ss(0., .85, w1.x);
  let c2 = 1. - ss(0., .8, w2.x);
  let c3 = 1. - ss(0., .75, w3.x);
  h = c1 * .42 + c2 * .3 + c3 * .24;
  alb = mix(vec3f(.012, .02, .006), vec3f(.085, .135, .028), ss(.15, .75, h));
  alb = mix(alb, vec3f(.20, .21, .05), c3 * ss(.5, .75, big) * .7);
  alb = mix(alb, vec3f(.12, .075, .03), ss(.62, .75, mid) * .6);
  alb *= .8 + .4 * w2.z;
  r = .92;
`
const FLESH = /* wgsl */ `
  // flesh / slime mat
  let w1 = wor(wb, vec2f(6.), 5.);
  let w2 = wor(wb, vec2f(22.), 6.);
  let vein = ss(.80, .95, rid(wb, vec2f(5.), 4));
  let v2 = ss(.82, .95, rid(wb + .4, vec2f(13.), 3));
  let c1 = 1. - ss(0., .9, w1.x);
  let c2 = 1. - ss(0., .7, w2.x);
  alb = mix(vec3f(.10, .035, .025), vec3f(.33, .17, .11), c1 * .6 + big * .4);
  alb = mix(alb, vec3f(.40, .30, .13), c2 * ss(.5, .65, mid));
  alb = mix(alb, vec3f(.13, .02, .035), vein * .8);
  alb = mix(alb, vec3f(.09, .03, .05), v2 * .6);
  h = .15 + c1 * .35 + c2 * .22 + vein * .24 + v2 * .1;
  r = .20 + mid * .28;
`
const BARK = /* wgsl */ `
  let g = rid(uv + vec2f(mid * .03, 0.), vec2f(14., 3.), 5);
  let k = ss(.35, .75, g);
  alb = mix(vec3f(.03, .02, .012), vec3f(.17, .115, .07), k) * (.7 + fine * .6);
  alb = mix(alb, vec3f(.10, .12, .06), ss(.6, .7, mid) * .6);
  h = g * .75 + fine * .15;
  r = .85;
`
const CLOTH = /* wgsl */ `
  let n = 90.;
  let wv = sin(uv.x * n * 6.2832) * sin(uv.y * n * 6.2832);
  let st = ss(.5, .62, fbm(wb, vec2f(4.), 5));
  let fold = rid(wb, vec2f(3.), 3);
  alb = vec3f(.34, .32, .28) * (.8 + .15 * wv) * (.7 + .5 * mid);
  alb = mix(alb, vec3f(.20, .17, .13), st * .16);
  h = .5 + wv * .1 + fold * .3 + mid * .1;
  r = .95;
`
const TILE = /* wgsl */ `
  // ceramic tile
  let n = 8.;
  let p = uv * n;
  let c = floor(p);
  let f = abs(fract(p) - .5) * 2.;
  let e = max(f.x, f.y);
  let gr = ss(.93, .965, e);
  let k = h1(c + 3.);
  let gone = 0.;
  let crack = ss(.03, .0, abs(wor(wb, vec2f(5.), 2.).y - wor(wb, vec2f(5.), 2.).x)) * step(.55, h1(c + 9.));
  let dirt = ss(.45, .75, fbm(wb, vec2f(6.), 6));
  alb = vec3f(.56, .58, .55) * (.88 + .16 * h1(c));
  alb = mix(alb, vec3f(.25, .19, .10), dirt * .55);
  alb = mix(alb, vec3f(.10, .08, .055), max(gr, crack * .8));
  alb = mix(alb, vec3f(.20, .18, .15) * (.6 + mid * .7), gone);
  h = mix(.8 + (k - .5) * .08, .45, max(gr, crack * .5)) - gone * (.4 - mid * .2) - ss(.8, 1., e) * .06;
  r = mix(.13 + dirt * .4, .9, max(gr, gone));
`
const EARTH = /* wgsl */ `
  let w = wor(uv, vec2f(26.), 2.);
  let peb = ss(.42, .2, w.x) * step(.6, w.z);
  alb = mix(vec3f(.045, .032, .02), vec3f(.13, .095, .06), mid) * (.7 + .6 * fine);
  alb = mix(alb, vec3f(.17, .16, .14) * (.6 + w.z * .6), peb);
  h = big * .35 + mid * .3 + peb * .3 + fine * .12;
  r = .95 - peb * .2;
`
const TIMBER = /* wgsl */ `
  // timber, grain along v
  let wx = uv + vec2f(fbm(uv, vec2f(4., 2.), 3) - .5, 0.) * .06;
  let d = fbm(wx, vec2f(6., 1.), 3);
  let g = .5 + .5 * sin(d * 74.);
  let fib = vn(uv * vec2f(230., 6.), vec2f(230., 6.)) * .6 + vn(uv * vec2f(90., 3.), vec2f(90., 3.)) * .4;
  let pore = ss(.74, .9, vn(uv * vec2f(300., 22.), vec2f(300., 22.)));
  alb = mix(vec3f(.115, .078, .050), vec3f(.235, .168, .112), g * .42 + fib * .58) * (.82 + .36 * big);
  alb = mix(alb, alb * .45, pore * .7);
  let wear = ss(.6, .72, mid);
  alb = mix(alb, alb * vec3f(.75, .74, .74), wear * .5);
  h = .62 + g * .08 + fib * .14 - pore * .22;
  r = .44 + fib * .14 + wear * .22;
`
const WALLPAPER = /* wgsl */ `
  // wallpaper: three patterns, one in each channel; the colours come from the wall
  let p = uv * vec2f(6., 4.);
  let sw = .16 * sin(p.y * 6.2832);
  let x = fract(p.x + .5 * (floor(p.y / 4.))) - .5;
  let st = ss(.022, .010, abs(x - sw * .5));
  var lf = 0.;
  for (var k = 0; k < 4; k++) {
    let fy = (f32(k) + .5) / 4.;
    let s = select(-1., 1., k % 2 == 0);
    var dy = fract(p.y) - fy;
    dy -= round(dy);
    let o = vec2f((x - .08 * sin(fy * 6.2832) - s * .17) * 1., dy * 1.5);
    let q = vec2f(o.x * .8 + s * o.y * .6, -s * o.x * .6 + o.y * .8);
    lf = max(lf, ss(1.05, .92, length(q / vec2f(.17, .062))) - ss(.012, .004, abs(q.y)) * .6);
  }
  let s2 = fract(uv.x * 10.);
  let band = ss(.0, .02, s2 - .5) * .34;
  let thin = ss(.012, .006, abs(s2 - .06)) + ss(.012, .006, abs(s2 - .44));
  let c2 = vec2f(s2 - .25, fract(uv.y * 10. + .5 * (floor(uv.x * 10.) % 2.)) - .5);
  let dot2 = ss(.075, .06, abs(c2.x) + abs(c2.y)) ;
  let q3 = fract(uv * 5.) - .5;
  let e = max(abs(q3.x), abs(q3.y));
  let rd = length(max(abs(q3) - .18, vec2f(0.))) + min(max(abs(q3.x), abs(q3.y)) - .18, 0.);
  let rr = ss(.0, .012, .27 - rd - .02) * ss(.0, .012, rd - .16) * .6 + ss(.0, .012, .10 - rd) *
    ss(.0, .012, rd + .03) + ss(.0, .01, -.10 - rd) * .8;
  alb = clamp(vec3f(max(st, lf), band + thin + dot2, rr), vec3f(0.), vec3f(1.)) * (.92 + .08 * fine);
  h = .7 + fine * .1 + mid * .08;
  r = .8 + fine * .1;
`
const CARPET = /* wgsl */ `
  // carpet, looped pile trodden flat along the usual ways
  let w = wor(uv, vec2f(120.), 4.);
  let lp = 1. - ss(0., .8, w.x);
  let tr = ss(.45, .65, big);
  alb = vec3f(.30, .29, .27) * (.45 + .6 * lp) * (.8 + .3 * w.z) * (1. - tr * .05) * (.96 + .08 * mid);
  h = .3 + lp * .5 * (1. - tr * .5) + mid * .1;
  r = .95;
`

export const TODAY = {
  name: 'Current',
  says: 'As the game is: large damage is baked into the pictures.',
  paints: [PAINT, STEEL, RUST, TREAD, GRATE, RUBBER, MOSS, FLESH, BARK, CLOTH, TILE, EARTH, TIMBER, WALLPAPER, CARPET],
  parts: {
    read: 'var a = h4(textureSampleGrad(A, As, suv, layer, gx, gy));',
    mended: /* wgsl */ `
    // where someone still paints over the chips
    if (id == 0) {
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
    }
    `,
    noise: /* wgsl */ `
    let n1 = h4(textureSampleLevel(N3, Vs, ap * .055, 0.));
    let n2 = h4(textureSampleLevel(N3, Vs, ap * .27, 0.));
    `,
    worn: ''
  }
}
TODAY.look = framed(TODAY.parts)
