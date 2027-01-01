// The cinemas: five short silent films, drawn while they run. One lever starts the next reel; the light of the picture
// falls on the seats.
// save.reels[room]: how many he has started there. save.films[i]: how many times he has seen film i to its end.
import { Mesh } from '../lib/things.js'
import { Geometry, Attribute } from '../lib/geometry.js'
import { sampler } from '../lib/gpu.js'
import { numberOf, luckOf } from '../lib/chance.js'
import { after } from '../lib/clock.js'

const luck = luckOf('cinema')

const LIB = `
  fn fh(p: vec2f) -> f32 {
    let q = fract(p * vec2f(.1031, .1030));
    let d = q + dot(q, q.yx + 33.33);
    return fract((d.x + d.y) * d.x * 7.13 + d.y);
  }
  fn fn2(p: vec2f) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (3. - 2. * f);
    return mix(mix(fh(i), fh(i + vec2f(1., 0.)), u.x), mix(fh(i + vec2f(0., 1.)), fh(i + vec2f(1., 1.)), u.x), u.y);
  }
  fn ff(p: vec2f) -> f32 {
    return fn2(p) * .53 + fn2(p * 2.03 + 7.1) * .29 + fn2(p * 4.1 + 3.7) * .18;
  }
  fn cap(p: vec2f, a: vec2f, b: vec2f, r: f32) -> f32 {
    let q = p - a;
    let d = b - a;
    return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r;
  }
  fn ink(d: f32, s: f32) -> f32 { return 1. - smoothstep(-.012, .012, d * s / .3); }
  fn man(p: vec2f, at: vec2f, s: f32, ph: f32) -> f32 {
    // somebody, seen against the light. ph: where in a step, 0 standing
    let q = (p - at) / s;
    let a = sin(ph) * .15;
    let b = abs(cos(ph)) * .015;
    var d = length(q - vec2f(.01, .93 + b)) - .068;
    d = min(d, cap(q, vec2f(0., .53), vec2f(.005, .77 + b), .088));
    d = min(d, cap(q, vec2f(0., .5), vec2f(a, .03), .04));
    d = min(d, cap(q, vec2f(0., .5), vec2f(-a, .03), .04));
    d = min(d, cap(q, vec2f(0., .77), vec2f(-a * .9 - .05, .48), .03));
    d = min(d, cap(q, vec2f(0., .77), vec2f(a * .9 + .05, .48), .03));
    return ink(d, s * 3.);
  }
  fn chair(p: vec2f, at: vec2f, s: f32) -> f32 {
    let q = (p - at) / s;
    var d = cap(q, vec2f(-.2, 0.), vec2f(-.22, 1.), .03);
    d = min(d, cap(q, vec2f(.2, 0.), vec2f(.2, .45), .03));
    d = min(d, cap(q, vec2f(-.2, .45), vec2f(.22, .45), .035));
    d = min(d, cap(q, vec2f(-.22, .78), vec2f(-.19, .78), .03));
    d = min(d, cap(q, vec2f(-.2, .18), vec2f(.2, .18), .018));
    return ink(d, s * 3.);
  }
  fn sea(p: vec2f, k: f32, T: f32, v: f32) -> f32 {
    // v 0 somebody walks along it, 1 a chair left there, 2 the water has come, 3 morning
    let hz = .44;
    let night = select(0., 1., v == 2.);
    let sx = .28 - .1 * v;
    let sy = select(hz + .2 - k * .1, hz + .3, v == 2.);
    let sd = length(p - vec2f(sx, sy));
    var c = mix(.62, .2, clamp((p.y - hz) * 1.6, 0., 1.)) * mix(1., .28, night);
    c += (ff(vec2f(p.x * 2.2 + T * .012, p.y * 8.)) - .5) * .3 * mix(1., .4, night) * smoothstep(hz, hz + .15, p.y);
    c = mix(c, 1.1, 1. - smoothstep(.052, .058, sd));
    c += .25 * exp(-sd * 7.);
    let tide = select(.13 + .012 * sin(T * .7), .12 + .17 * k, v == 2.);
    let shore = tide + .02 * sin(p.x * 3. + 1.) + .008 * sin(p.x * 11. + T * .5);
    if (p.y < hz) {
      let d = hz - p.y;
      let w = ff(vec2f(p.x / (d + .07) * 2.6, 1.6 / (d + .05) + T * .55));
      c = mix(.36, .15, d * 2.6) * mix(1., .35, night) + (w - .5) * .3 * mix(1., .6, night);
      c += exp(-abs(p.x - sx) * 3.2 / (d + .12)) * smoothstep(.5, .72, w) * .9;
      let e = p.y - shore;
      c = mix(c, .8 * mix(1., .55, night), (1. - smoothstep(0., .02, abs(e))) *
        step(.35, fn2(vec2f(p.x * 40., T * .8))));
      if (e < 0.) {
        c = mix(.34, .2, clamp(-e * 14., 0., 1.)) * mix(1., .4, night) + (ff(p * vec2f(26., 60.)) - .5) * .1;
      }
    }
    if (v == 0.) {
      let x = -.75 + k * .9;
      c = mix(c, .03, man(p, vec2f(x, .1), .15, T * 5.2));
      if (p.y < .1 && p.y > .085 && p.x < x) { c -= .1 * step(.55, fract(p.x * 26.)); }
    }
    if (v == 1. || v == 2.) {
      let ch = chair(p, vec2f(-.32, .09), .19);
      c = mix(c, .03, ch * step(shore - .012, p.y + select(0., 1., v == 1.)));
    }
    if (v == 3.) {
      for (var i = 0.; i < 5.; i += 1.) {
        let b = vec2f(-.9 + fract(i * .37 + T * .013) * 2., .68 + i * .035 + .01 * sin(T + i));
        let q = p - b;
        c = mix(c, .05, (1. - smoothstep(.002, .006, abs(q.y - abs(q.x) * (.35 + .3 * sin(T * 4. + i * 2.))))) *
          step(abs(q.x), .022));
      }
    }
    return c;
  }
  fn hills(p: vec2f, k: f32, T: f32, v: f32) -> f32 {
    // v 0 one moon and a dark house, 1 two moons and a lit window, 2 the morning
    let day = select(0., 1., v == 2.);
    var c = mix(.1, .03, p.y) + day * mix(.62, .12, p.y);
    c += step(.9965, fh(floor(p * 210.))) * .7 * (1. - day) * step(.5, p.y);
    let m1 = p - vec2f(-.45 + .12 * k + v * .1, .74 + .03 * k);
    c = mix(c, .92 - .25 * ff(p * 14.), 1. - smoothstep(.108, .112, length(m1)));
    c += .1 * exp(-length(m1) * 5.) * (1. - day * .7);
    if (v > .5) {
      let m2 = p - vec2f(.62 - .34 * k, .6 + .24 * k - .1 * day);
      c = mix(c, .7 - .2 * ff(p * 22.), 1. - smoothstep(.052, .055, length(m2)));
    }
    for (var i = 0.; i < 4.; i += 1.) {
      let y = .5 - i * .1 + .13 * (ff(vec2f(p.x * (1.1 + i * .5) + i * 9.3, i)) - .5) + .012 *
        fn2(vec2f(p.x * 40., i)) * step(1.5, i);
      c = mix(c, mix(.13, .035, i / 3.) + day * mix(.36, .02, i / 3.), 1. - smoothstep(y - .004, y + .004, p.y));
    }
    let h = p - vec2f(.32, .205);
    let on = select(select(0., 1., v == 1. && fract(k * 2.3) > .32), .25, v == 2.);
    let body = max(abs(h.x) - .1, abs(h.y - .05) - .05);
    let roof = max(abs(h.x) + (h.y - .1) * 1.15 - .125, .1 - h.y);
    c = mix(c, .015, 1. - smoothstep(0., .004, min(body, roof)));
    c = mix(c, .015, step(abs(h.x - .055), .012) * step(abs(h.y - .16), .04));
    c = mix(c, .95, on * step(abs(h.x + .04), .02) * step(abs(h.y - .055), .02) * step(.0025, abs(h.x + .04)) *
      step(.0025, abs(h.y - .055)));
    c += on * .22 * exp(-length(h - vec2f(-.04, .05)) * 16.);
    if (v == 1. && k > .5) {
      c = mix(c, .02, man(p, vec2f(.281, .222), .045, 0.) * step(abs(h.x + .04), .02));
    }
    if (v == 2.) { c = mix(c, .02, man(p, vec2f(.32 - .55 * k, .175 - .02 * k), .1, T * 5.)); }
    return c;
  }
  fn street(p: vec2f, k: f32, T: f32, v: f32) -> f32 {
    // v 0 only rain, 1 somebody with an umbrella, 2 it has stopped
    let L = vec2f(-.28, .82);
    let g = .2;
    let dry = select(0., 1., v == 2.);
    var q = p;
    if (p.y < g) {
      q = vec2f(p.x + (fn2(vec2f(p.x * 18., p.y * 90. + T * 3. * (1. - dry))) - .5) * .05 * (g - p.y) * 8., g +
        (g - p.y) * 1.7);
    }
    let b = floor(q.x * 3.6);
    let top = .52 + .34 * fh(vec2f(b, 3.));
    var c = mix(.12, .05, q.y);
    if (q.y < top) {
      c = .045 + .02 * fh(vec2f(b, 9.));
      let w = fract(vec2f(q.x * 3.6 * 3., q.y * 11.));
      let id = floor(vec2f(q.x * 3.6 * 3., q.y * 11.));
      if (abs(w.x - .5) < .22 && abs(w.y - .5) < .3 && q.y > .3) {
        c = select(.02, .5, fh(id) > .87);
      }
    }
    let dl = length(q - L);
    let cone = smoothstep(.0, .2, L.y - q.y) * exp(-abs(q.x - L.x) / (.05 + max(0., L.y - q.y) * .42) * 1.5);
    c += .34 * cone * step(q.y, L.y) + .5 * exp(-dl * 9.);
    c = mix(c, 1.1, 1. - smoothstep(.028, .034, dl));
    c = mix(c, .02, step(abs(q.x - L.x - .11), .007) * step(q.y, .87) + step(abs(q.y - .868), .006) *
      step(abs(q.x - L.x - .055), .06));
    if (v == 1.) {
      let at = vec2f(.95 - 1.5 * k, g);
      let m = q - at - vec2f(0., .37);
      var d = max(length(m * vec2f(1., 1.5)) - .15, -m.y);
      d = min(d, cap(q, at + vec2f(.03, .2), at + vec2f(0., .47), .004));
      c = mix(c, .015, max(man(q, at, .33, T * 5.6), 1. - smoothstep(0., .005, d)));
    }
    if (v == 2.) {
      let m = (q - vec2f(-.12, g + .075));
      let r = vec2f(m.x * .8 + m.y * .6, m.y * .8 - m.x * .6);
      let d = min(max(length(r * vec2f(1., 1.5)) - .13, -r.y), cap(r, vec2f(0., .08), vec2f(0., -.1), .004));
      c = mix(c, .015, 1. - smoothstep(0., .005, d));
      let dr = fract(T * .4);
      let rd = length((p - vec2f(-.3, .08)) * vec2f(1., 3.4));
      c += .2 * (1. - smoothstep(0., .012, abs(rd - dr * .16))) * (1. - dr);
    }
    if (p.y < g) { c = c * .62 + .01; }
    if (v < 2.) {
      for (var i = 0.; i < 3.; i += 1.) {
        let s = p * vec2f(46. - i * 11., 2.2) + vec2f(p.y * 3. + i * 5.3, T * (5.2 - i));
        let id = floor(s);
        c += step(.8, fh(id)) * (1. - smoothstep(.0, .16, abs(fract(s.x) - .5))) * smoothstep(.1, .9, fract(s.y)) *
          (.05 + .28 * cone);
      }
    }
    return c;
  }
  fn field(p: vec2f, k: f32, T: f32, v: f32) -> f32 {
    // v 0 a child on a swing, 1 somebody running, with a kite, 2 the swing, still going
    let gust = ff(vec2f(p.x * 1.4 - T * .7, 2.));
    var c = mix(.82, .45, p.y);
    c += (ff(vec2f(p.x * 1.7 - T * .02, p.y * 4.2)) - .5) * .5 * smoothstep(.3, .6, p.y);
    c = mix(c, .4, 1. - smoothstep(.0, .01, p.y - .33 - .06 * ff(vec2f(p.x * 2., 5.))));
    if (v == 1.) {
      let x = -.8 + 1.3 * k;
      let kt = vec2f(x - .34 + .05 * sin(T * .9), .76 + .05 * sin(T * 1.3));
      let hd = vec2f(x + .02, .38);
      let q = p - kt;
      let r = vec2f(q.x * .8 + q.y * .6, q.y * .8 - q.x * .6);
      c = mix(c, .06, 1. - smoothstep(0., .006, abs(r.x) * 1.5 + abs(r.y) - .062));
      for (var i = 1.; i < 6.; i += 1.) {
        c = mix(c, .1, 1. - smoothstep(.007, .011,
          length(q - vec2f(-.032 * i - .03, -.03 * i - .035 + .014 * sin(T * 5. - i)))));
      }
      c = mix(c, .2, 1. - smoothstep(.0012, .003, cap(p, kt, hd, 0.)));
      c = mix(c, .05, man(p, vec2f(x, .262), .15, T * 9.));
    } else {
      let A = select(.42, .4 * exp(-k * 2.2) + .03, v == 2.) * sin(T * 1.75);
      let o = vec2f(.02, .73);
      let dn = vec2f(sin(A), -cos(A));
      let e = o + dn * .42;
      let sd = vec2f(cos(A), sin(A));
      var s = min(cap(p, o - sd * .035, e - sd * .035, .0015), cap(p, o + sd * .035, e + sd * .035, .0015));
      s = min(s, cap(p, e - sd * .05, e + sd * .05, .006));
      if (v == 0.) {
        let up = -dn;
        s = min(s, cap(p, e + up * .03, e + up * .1, .02));
        s = min(s, length(p - e - up * .145) - .022);
        s = min(s, cap(p, e + up * .015, e + sd * .07 * (1. + A), .011));
        s = min(s, cap(p, e + sd * .07 * (1. + A), e + sd * (.09 + .06 * A) - up * .06 * (1. - A), .009));
      }
      c = mix(c, .05, 1. - smoothstep(0., .004, s));
      var t = cap(p, vec2f(.56, .15), vec2f(.52, .72), .045 + .03 * exp(-(p.y - .2) * 9.));
      t = min(t, cap(p, vec2f(.53, .62), vec2f(-.12, .75), .016));
      let cr = length((p - vec2f(.46, .92)) * vec2f(.62, 1.15)) - .3 + .16 *
        (ff(p * 9. + vec2f(gust * .4, 0.)) - .5) + .07 * fn2(p * 34. + gust);
      c = mix(c, .05 + .1 * step(.72, fn2(p * 26. + gust)), 1. - smoothstep(0., .006, min(t, cr)));
    }
    for (var i = 0.; i < 3.; i += 1.) {
      let f = 34. + i * 16.;
      let sx = p.x * f + (gust - .5) * p.y * 40. + i * 3.7;
      let hgt = .27 - i * .06 + .1 * fh(vec2f(floor(sx), i)) - .1 * abs(fract(sx) - .5) + .03 * gust;
      c = mix(c, .3 - i * .1 + gust * .18, 1. - smoothstep(hgt - .008, hgt + .008, p.y));
    }
    return c;
  }
  fn planet(p: vec2f, k: f32, T: f32, v: f32) -> f32 {
    // the way down, seen from a window
    var c = step(.997, fh(floor(p * 190.))) * .8;
    let R = .5 + k * .55;
    let o = vec2f(.35, -.12 - k * .4);
    let q = (p - o) / R;
    let r = length(q);
    if (r < 1.) {
      let z = sqrt(1. - r * r);
      let s = vec2f(atan2(q.x, z) + T * .012, asin(clamp(q.y, -1., 1.)));
      let lit = clamp(dot(vec3f(q, z), normalize(vec3f(-.7, .55, .45))), 0., 1.);
      let land = smoothstep(.5, .56, ff(s * 3.1));
      let cl = smoothstep(.5, .75, ff(s * vec2f(4., 9.) + vec2f(T * .02, 0.)));
      c = (mix(.22, .5, land) + cl * .6) * lit * 1.15 + .01;
    }
    c += .3 * exp(-abs(r - 1.) * 26.) * clamp(dot(normalize(q), vec2f(-.76, .6)), 0., 1.);
    let a = vec2f(-.62 + k * .5, .8 - k * .28);
    let u = p - a;
    let w = vec2f(u.x * .87 - u.y * .49, u.y * .87 + u.x * .49);
    let sc = .15 * (1. - k * .45);
    let s = w / sc;
    let d = min(max(abs(s.x) - 1., abs(s.y) - .13), max(abs(s.x + .78) - .16, abs(s.y) - .24));
    c = mix(c, .16 + .5 * step(.05, s.y) + .3 * step(.8, fract(s.x * 9.)) * step(abs(s.y), .03), 1. -
      smoothstep(0., .02, d));
    return c;
  }
`

const FILM = `
  fn film(uv: vec2f, wp: vec3f, eye: vec3f) -> vec4f {
    let a = now.a;
    let b = now.b;
    let tone = now.tone;
    // a: scene, version, how far into the shot, seconds; b: 0 dark 1 picture 2 card 3 countdown 4 white, which card,
    // brightness, frame number
    var p = vec2f(uv.x * 2. - 1., uv.y);
    let fr = b.w;
    p += (vec2f(fh(vec2f(fr, 1.)), fh(vec2f(fr, 2.))) - .5) * .0035;
    var c = 0.;
    let cuv = vec2f(p.x * .5 + .5, (b.y + 1. - p.y) * .25);
    let card = textureSampleLevel(cards, Cs, cuv, 0.).r;
    if (b.x == 1.) {
      if (a.x == 0.) {
        c = sea(p, a.z, a.w, a.y);
      } else if (a.x == 1.) {
        c = hills(p, a.z, a.w, a.y);
      } else if (a.x == 2.) {
        c = street(p, a.z, a.w, a.y);
      } else if (a.x == 3.) {
        c = field(p, a.z, a.w, a.y);
      } else {
        c = planet(p, a.z, a.w, a.y);
      }
      c = clamp(c, 0., 1.2);
      c *= smoothstep(0., .05, a.z) * smoothstep(1., .95, a.z);
    } else if (b.x == 2.) {
      c = .035 + card * .8;
      let e = max(abs(p.x) - .9, abs(p.y - .5) - .42);
      c += .35 * (1. - smoothstep(.002, .005, abs(e)));
    } else if (b.x == 3.) {
      let q = p - vec2f(0., .5);
      let an = fract(atan2(q.x, q.y) / 6.2832 + 1.);
      c = select(.42, .3, an < a.z);
      let r = length(q);
      c = mix(c, .08, 1. - smoothstep(.003, .006, min(abs(r - .36), min(abs(r - .31), min(abs(q.x), abs(q.y))))));
      let n = 3. - a.y;
      let s = q / .16;
      var d = 9.;
      if (n == 1.) {
        d = max(abs(s.x) - .12, abs(s.y) - 1.);
      } else {
        let u = vec2f(s.x, abs(s.y - .0) - .5);
        d = abs(length(vec2f(max(abs(s.x) - .1, 0.), abs(s.y) - .5 )) - .42) - .13;
        if (n == 3.) {
          d = select(d, 9., s.x < -.1 && abs(s.y) < .62);
        } else {
          d = select(d, 9., (s.x < -.1 && s.y > 0. && s.y < .62) || (s.x > .1 && s.y < 0. && s.y > -.62));
        }
      }
      c = mix(c, .05, 1. - smoothstep(0., .05, d));
    } else if (b.x == 4.) {
      c = .9;
    }
    let sx = fh(vec2f(floor(fr * .13), 5.)) * 2. - 1.;
    c += .16 * (1. - smoothstep(.0008, .002, abs(p.x - sx - .004 * sin(p.y * 9.)))) *
      step(.55, fh(vec2f(floor(fr * .13), 8.)));
    let sp = vec2f(fh(vec2f(fr, 11.)) * 2. - 1., fh(vec2f(fr, 12.)));
    c -= .5 * (1. - smoothstep(.004, .009, length((p - sp) * vec2f(1., .6)))) * step(.72, fh(vec2f(fr, 13.)));
    c += (fh(floor(p * vec2f(260., 260.)) + fr * 1.7) - .5) * .09 * (.3 + c);
    c *= .93 + .07 * fh(vec2f(fr, 21.));
    c *= 1. - .35 * dot((uv - .5) * vec2f(1.1, .9), (uv - .5) * vec2f(1.1, .9)) * 2.;
    let e = min(min(uv.x, 1. - uv.x) * 2., min(uv.y, 1. - uv.y));
    c *= smoothstep(0., .012, e);
    let l = max(c, 0.);
    let o = (tone.rgb * l + vec3f(.0035, .0036, .004)) * b.z * exp(-distance(wp, eye) * .012);
    return vec4f(o / (1. + max(o.r, max(o.g, o.b))), 1.);
  }
`

const BEAM = `
  fn beam(uv: vec2f, wp: vec3f) -> vec4f {
    let k = now.k; // uv.x: from the lens to the screen; uv.y: across. Dust going through it
    let q = wp.xy * 2.3 + wp.zy * 1.7;
    let n = ff(q + vec2f(k.w * .05, -k.w * .03));
    let s = .5 + .5 * fn2(vec2f(uv.y * 17., k.w * 1.3));
    let a = k.xyz * s * (.35 + n) * smoothstep(0., .02, uv.x) * (1. - uv.x * .8) * smoothstep(0., .2, uv.y) *
      smoothstep(1., .8, uv.y);
    return vec4f(a / (1. + max(a.r, max(a.g, a.b))), 0.);
  }
`

// [title, shots [scene, version], cards, colour of the light, root note, scale, what he thinks at the end]
const FILMS = [
  ['LANDFALL', [[4, 0], [0, 0], [3, 1]], ['They had been told\nabout the wind.',
    'Nobody had been told\nhow loud it is.'], [1, .86, .62], 57, [0, 3, 7, 10, 12],
    'You had forgotten that a horizon is not a wall.'],
  ['THE TIDE', [[0, 1], [0, 2], [0, 3]], ['She said she would only\nbe a minute.', 'The sea is never late.'], [.66, .82,
    1], 52, [0, 3, 5, 7, 10], 'The chair was there, and then it was not. You did not see it go. You were watching.'],
  ['TWO MOONS', [[1, 0], [1, 1], [1, 2]], ['One light, seen from\nvery far away.', 'It was enough\nto walk by.'], [.78,
    .86, 1], 55, [0, 4, 7, 9, 12], 'Somebody left a lamp on. In the film, that is. You think it was only in the film.'],
  ['ORDINARY RAIN', [[2, 0], [2, 1], [2, 2]], ['On such evenings\none hurried home.',
    'Afterwards nobody could\nsay when it stopped.'], [.9, .94, 1], 50, [0, 2, 3, 7, 9],
    'You catch yourself holding out a hand, palm up.'],
  ['LAST SUMMER', [[3, 0], [3, 1], [3, 2]], ['Higher, she said.', 'And then it was\ntime to go in.'], [1, .8, .5], 60, [
    0,
    4,
    5,
    7,
    11
  ], 'The swing goes on for a while after everybody has left. Swings do.']
]

// the running order, in seconds: countdown, title, shot, card, shot, card, shot, the end, white
const PLAN = [[3, 3], [2, 5, 0], [1, 17, 0], [2, 5, 1], [1, 17, 1], [2, 5, 2], [1, 19, 2], [2, 5, 3], [4, 2.5]]
const LONG = PLAN.reduce((sum, other) => sum + other[1], 0)
const GLOW = [[.45, .38, .5, .28], [.12, .16, .4], [.13, .13, .12], [.55, .6, .55], [.3]]

export class Cinema {
  constructor(game) {
    this.game = game
    this.on = new Map()
  }

  kit() { // made once, the first time he comes near a cinema
    const renderer = this.game.renderer
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 1024
    canvas.getContext('2d')
    const own = renderer.given({ now: 'uniform Now', cards: 'texture_2d<f32>', Cs: 'sampler' })
    const now = renderer.uniform(16)
    const cards = renderer.picture2d(canvas, 512, 1024, { mips: false })
    const all = { attributes: { position: 'float32x3', uv: 'float32x2' }, own, gives: { wp: 'vec3f', uv: 'vec2f' },
      corner: 'o.wp = wp; o.uv = v.uv;' }
    const STRUCT = 'struct Now { a: vec4f, b: vec4f, tone: vec4f, k: vec4f }'
    const picture = renderer.material({ ...all, name: 'film', code: [STRUCT, LIB, FILM],
      dot: 'return film(o.uv, o.wp, eye.at.xyz);' })
    const beam = renderer.material({ ...all, name: 'beam', sees: 'both', blend: 'light', code: [STRUCT, LIB, BEAM],
      dot: 'return beam(o.uv, o.wp);' })
    picture.own = beam.own = own.with({ now: now.buffer, cards, Cs: sampler(renderer.device) })
    return { canvas, cards, now, picture, beam }
  }

  cards(shown) {
    const { canvas } = this.kind
    const pen = canvas.getContext('2d')
    const [title, , cards] = FILMS[shown]
    pen.fillStyle = '#000'
    pen.fillRect(0, 0, 512, 1024)
    pen.fillStyle = '#fff'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    ;[title, ...cards, 'THE END'].forEach((card, step) => {
      const lines = card.split('\n')
      const big = step === 0 || step === 3
      pen.font = `${big ? '' : 'italic '}${big ? 50 : 36}px Georgia, 'Times New Roman', serif`
      lines.forEach((value, index) =>
        pen.fillText(value, 256, step * 256 + 128 + (index - (lines.length - 1) / 2) * 50, 450)
      )
      if (step === 0) { pen.fillRect(216, 128 + 44, 80, 2) }
    })
    this.game.renderer.repaint(this.kind.cards, canvas)
    this.shown = shown
  }

  load(loaded) {
    const use = loaded.uses.find(use => use.type === 'reel')
    if (!use) return
    this.kind ||= this.kit()
    const [corner, right, cast, eye] = [...use.scr, use.eye]
    const other = right.map((v, i) => v + cast[i] - corner[i])
    const geo = (points, uvs, corners) =>
      new Geometry({ position: new Attribute(new Float32Array(points.flat()), 3),
        uv: new Attribute(new Float32Array(uvs.flat()), 2) }, corners)
    const pic = new Mesh(geo([corner, right, other, cast], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3]),
      this.kind.picture)
    const mid = (across, down) => corner.map((v, i) => v + (right[i] - v) * across + (cast[i] - v) * down)
    const points = []
    const uvs = []
    const corners = []
    for (const [innerAcross, innerDown, across, down] of [[0, .5, 1, .5], [0, .22, 1, .22], [0, .78, 1, .78], [.5, 0,
      .5, 1], [.2, 0, .2, 1], [.8, 0, .8, 1]])
    {
      const count = points.length
      points.push(eye, eye, mid(across, down), mid(innerAcross, innerDown))
      uvs.push([0, 0], [0, 1], [1, 1], [1, 0])
      corners.push(count, count + 1, count + 2, count, count + 2, count + 3)
    }
    const ray = new Mesh(geo(points, uvs, corners), this.kind.beam)
    ray.shadowless = true
    ray.renderOrder = 5
    pic.frustumCulled = ray.frustumCulled = false
    this.game.renderer.scene.add(pic, ray)
    const inShip = v => v.map((x, i) => x + loaded.origin[i])
    const lamp = loaded.lampsW[0]
    const lamps = [.2, .8].map(across => ({
      pos: inShip(mid(across, .45)).map((v, i) => v + (eye[i] - corner[i]) * (i === 1 ? 0 : .09)),
      color: [0, 0, 0],
      burns: 1,
      reach: 24,
      min: lamp?.min || loaded.min,
      max: lamp?.max || loaded.max,
      brightness: 0
    }))
    loaded.lampsW.push(...lamps)
    const show = { loaded, use, pic, ray, lamps, time: -1,
      showing: (numberOf('film shown', loaded.room.seed) + (this.game.save.reels?.[loaded.id] || 0)) % 5,
      worldPos: inShip(mid(.5, .5)), eye: inShip(eye), frames: 0 }
    this.on.set(loaded.id, show)
  }

  unload(loaded) {
    const show = this.on.get(loaded.id)
    if (!show) return
    for (const mesh of [show.pic, show.ray]) {
      this.game.renderer.scene.remove(mesh)
      mesh.geometry.dispose()
    }
    this.on.delete(loaded.id)
  }

  target(u) {
    const show = this.on.get(u.room.id)
    const game = this.game
    const save = game.save
    if (!show) return null
    if (show.time >= 0) {
      return { label: 'Stop the film', act: () => {
        show.time = -1
        show.gone = true
        game.audio.clunk(u.worldPos)
        game.ui.say('The picture shrinks to a point, and the hall is bigger than before.', 5)
      } }
    }
    return { label: 'Start the film', sub: FILMS[show.showing][0], act: () => {
      game.audio.clunk(u.worldPos)
      if (!u.on && !game.world.powered(u.room.id)) {
        return game.ui.say('The lever goes down and comes back up by itself. No power in this section.', 6)
      }
      show.time = 0
      show.frames = 0
      show.gone = false
      this.cards(show.showing)
      game.ui.say(
        save.reels
          ? 'High up behind you, a reel begins to turn.'
          : 'High up behind you, a reel begins to turn. Any seat will do.',
        6
      )
    } }
  }

  end(show) {
    const game = this.game
    const save = game.save
    const film = FILMS[show.showing]
    const here = game.world.current?.id === show.loaded.id
    ;(save.reels ||= {})[show.loaded.id] = (save.reels[show.loaded.id] || 0) + 1
    show.time = -1
    show.gone = true
    if (here) {
      ;(save.films ||= {})[show.showing] = (save.films[show.showing] || 0) + 1
      save.rest = Math.min(100, save.rest + 8)
      game.ui.say(film[6], 9)
      if (luck.chance(.4)) {
        after(() => {
          const spot = game.player.pos
          const pos = [spot[0] + (show.eye[0] - show.worldPos[0]) * .25, spot[1] + 1,
            spot[2] + (show.eye[2] - show.worldPos[2]) * .25]
          game.audio.noise(pos, .5, .09, 340, 1.2, 'lowpass', .9)
          game.audio.tone(pos, .35, .12, 150, 90, 'triangle', .8)
          after(() => game.audio.noise(pos, .3, .06, 420, 1.2, 'lowpass', .9), 190)
          save.hints++
          after(() => game.ui.say('Behind you, a few rows up, a seat folds shut.', 7), 900)
        }, 10500)
      }
    }
    show.showing = (show.showing + 1) % 5
  }

  update(dt) {
    let main = null
    for (const show of this.on.values()) {
      const visible = show.loaded.mesh.visible
      for (const mesh of [show.pic, show.ray]) {
        mesh.visible = visible
        mesh.position.copy(show.loaded.mesh.position)
      }
      if (show.time >= 0) {
        show.time += dt
        if (show.time >= LONG) this.end(show)
      }
      if (visible && (!main || show.loaded.id === this.game.world.current?.id)) main = show
      for (const lamp of show.lamps) lamp.color = [0, 0, 0]
    }
    if (!main) return
    const nearest = main
    const renderer = this.game.renderer
    const film = FILMS[nearest.showing]
    const grain = Math.floor(renderer.time * 18) % 4096
    nearest.ray.visible = false
    if (this.shown === undefined) this.cards(nearest.showing)
    let mode = 0
    let scene = [0, 0]
    let intoShot = 0
    let card = 0
    let bright = 0
    let seconds = 0
    if (nearest.time >= 0) {
      let time = nearest.time
      let j = 0
      while (time >= PLAN[j][1]) time -= PLAN[j++][1]
      const other = PLAN[j]
      mode = other[0]
      seconds = time + j * 40
      if (mode === 1) {
        scene = film[1][other[2]]
        intoShot = time / other[1]
        const glow = GLOW[scene[0]]
        bright = (glow[scene[1]] ?? glow[0]) * Math.min(1, intoShot * 20, (1 - intoShot) * 20)
      } else if (mode === 2) {
        card = other[2]
        bright = .08
      } else if (mode === 3) {
        scene = [0, Math.floor(time)]
        intoShot = time % 1
        bright = .3
      } else {
        bright = .8
      }
      this.sound(nearest, time, j, dt)
    } // stopped on its last picture, a very long time ago
    else if (nearest.use.on && !nearest.gone) {
      mode = 1
      scene = film[1][2]
      intoShot = .93
      seconds = 12.4
      const glow = GLOW[scene[0]]
      bright = (glow[scene[1]] ?? glow[0]) * .8
    }
    const flicker = .93 + .07 * Math.sin(grain * 7.7)
    const filmColor = film[3]
    seconds = Math.floor(seconds * 18) / 18
    this.kind.now.set(...scene, intoShot, seconds, mode, card, 1.15, grain, ...filmColor, 1,
      ...filmColor.map(v => v * bright * flicker * .1), renderer.time)
    nearest.ray.visible = bright > 0
    for (const other of this.on.values()) other.pic.visible = other === nearest && mode > 0
    for (const lamp of nearest.lamps) lamp.color = filmColor.map(v => v * bright * flicker * 6)
  }

  // the projector at the back, and somebody long ago at a piano below the screen
  sound(show, time, j, dt) {
    const audio = this.game.audio
    const film = FILMS[show.showing]
    show.tickIn = (show.tickIn || 0) - dt
    if (show.tickIn < 0) {
      show.tickIn = .11
      audio.noise(show.eye, .16, .02, 2300 + luck.random() * 400, 3, 'bandpass', .3, .001)
    }
    if (j < 1 || j > 7) return
    show.nextNote = (show.nextNote || 0) - dt
    if (show.nextNote > 0) return
    const count = show.frames++
    const notes = film[5]
    const slow = show.showing === 3 ? .62 : show.showing === 4 ? .54 : .74
    show.nextNote = slow * (count % 8 === 7 ? 1.7 : 1)
    const bar = Math.floor(count / 8)
    const root = film[4] + [0, -4, 3, -2, 0, 5, -4, -5][bar % 8]
    const pitchOf = measure => 440 * 2 ** ((measure - 69) / 12)
    const hit = (note, v, len) => {
      const pitch = pitchOf(note) * (1 + ((note * 7) % 5 - 2) * .0009)
      audio.tone(show.worldPos, v, len, pitch, pitch * .999, 'triangle', .9, .004)
      audio.tone(show.worldPos, v * .3, len * .5, pitch * 2, pitch * 1.998, 'sine', .9, .004)
    }
    if (count % 8 === 0) {
      hit(root - 12, .34, 4.2)
      hit(root - 5, .16, 3.4)
    }
    const pat = [0, 2, 3, 2, 4, 3, 1, 2]
    const note = numberOf('tune', show.showing * 31 + bar % 4, count % 8) % 7
    if (note !== 6) {
      hit(root + notes[(pat[count % 8] + (note === 5 ? 1 : 0)) % 5] + (note === 4 ? 12 : 0), .2, 2.6)
    }
  }
}
