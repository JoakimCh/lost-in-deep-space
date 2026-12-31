// What the baked materials look like in one dot: their pictures, and the grime, rust, moss and puddles that lie on them.
// A piece of the surface shader (uber in lib.js), which puts it between what it knows about the dot and the light.
//
// Another way of painting would be another function like this one. It gets the same and must give the same, under these
// names:
//   gets   id, ex: material and variant. ch: colour, ch.a how wet. mh: y how damp, z moss. dirt, filth: how neglected.
//          fld: moss, rust and water of this place. wp, ap: where, in the window and in the ship. uv with ux and uy, px
//          and py: how they change from dot to dot. N0, V, dist: which way it faces, where he is. q: 0 to 2, how much
//          detail. time
//   gives  N, alb, rough, metal, h (height, low is darker) as var. Fills in emis and trans (light shines through)
//   gives  n1, n2, n3, n4 (noise, coarse to fine), spots, grow and gm (moss): special.js reads them
// The pictures A, B and C come from bake.js

// Which picture each material takes (MATERIAL in ship/geo.js), and how often each picture is repeated in a metre
const LAYERS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 6, 5, 5, 10, 9, 7, 5, 9, 0, 5, 12, 13, 14]
const SCALES = [.55, .7, .6, 1., 1., 1.4, 1.1, .9, 1.3, 1.6, .8, .6, .9, .8, 1.1]
export const repeatOf = material => 1 / SCALES[LAYERS[material]] // in metres

// how near one must be, in metres, for what is only drawn close up: scratches begin and are there in full, relief
export const NEAR = { begin: 5, full: 1.5, relief: 4 }
const [BEGIN, FULL, RELIEF] = Object.values(NEAR).map(metres => metres.toFixed(1))

export const LOOK = (full, bare) => /* wgsl */ `
    // cotangent frame, no stored tangents
    let pyn = cross(py, N0);
    let pxn = cross(N0, px);
    var T = pyn * ux.x + pxn * uy.x;
    var Bt = pyn * ux.y + pxn * uy.y;
    let im = inverseSqrt(max(max(dot(T, T), dot(Bt, Bt)), 1e-20));
    T *= im;
    Bt *= im;
    var LMAP = array<i32, 25>(${LAYERS});
    let bk = id < 12 || id > 21; // bk: a baked surface that dirt, moss and water take hold of
    var USC = array<f32, 15>(${SCALES});
    let layer = LMAP[clamp(id, 0, 24)];
    let us = USC[layer];
    var suv = uv * us;
    let gx = ux * us;
    let gy = uy * us;
    let near = dist < ${RELIEF} && q > 1.5 && bk;
    if (near) {
      // parallax: walk the baked height field a few steps
      let vt = vec3f(dot(V, T), dot(V, Bt), max(dot(V, N0), .25));
      let scale = select(.006, .02, id == 4) * us * (1. - dist / ${RELIEF}) *
        select(1., smoothstep(.1, .45, abs(dirt) * 1.984), id == 0);
      let d = vt.xy / vt.z * scale;
      var h = 1.;
      var last = 1.;
      var duv = vec2f(0.);
      for (var i = 0; i < 7; i++) {
        let s = textureSampleGrad(A, As, suv - duv, layer, gx, gy).a;
        if (s >= h) { break; }
        last = h;
        h -= 1. / 7.;
        duv += d / 7.;
      }
      suv -= duv;
    }
    var a = h4(textureSampleGrad(A, As, suv, layer, gx, gy));
    var b = h4(textureSampleGrad(B, As, suv, layer, gx, gy));
    var alb = a.rgb * ch.rgb * 1.0;
    var nt = b.xy * 2. - 1.;
    var rough = b.z;
    var metal = b.w;
    var h = a.a;
    let clean = saturate(1. - filth * 1.6); // condition of this place: 0 spotless, 1 neglected, 1.7 foul
    // tint about 1 and up, not copper or brass: stainless, brushed and wiped down
    if (id == 1) {
      let st = smoothstep(.85, 1.15, min(ch.r, ch.b)) * (1. - .45 * min(filth, 1.));
      alb = mix(alb, ch.rgb * (.2 + a.r * .85), st);
      nt *= 1. - st * .7;
      h = mix(h, .8, st);
      metal = mix(metal, .72, st);
    }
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
    var fine = h3(0.);
    if (q > .5 && dist < select(${BEGIN}, 2.5, id == 15) && (bk || id == 15)) {
      // close up every material has a second picture, of scratches, threads and pores (CLOSE1 in bake.js)
      let m = (h4(textureSampleGrad(C, As, suv * 5.3, layer, gx * 5.3, gy * 5.3)) - .5) *
        hf(smoothstep(select(${BEGIN}, 2.5, id == 15), select(${FULL}, .8, id == 15), dist));
      fine = m.xyz;
      let top = select(hf(1.), .12 + .88 * smoothstep(.5, .75, h), id == 3);
      /* on deck plate only the raised part is bare metal, the grime between hides the rest */ nt += m.xy * 2. *
        top;
      alb *= 1. + 1.5 * m.z * top;
      rough = clamp(rough + m.w * .8 * top - select(hf(0.), top * .1 * hf(smoothstep(5., 1.5, dist)), id == 3),
        .05, 1.);
    }
    let flesh = dirt < -.02;
    let grow = hf(smoothstep(.40, .68, fld.x));
    let rust = hf(smoothstep(.25, .75, fld.y));
    let wet = hf(smoothstep(.42, .66, fld.z)) * min(filth * 1.1, 1.25);
    let n1 = h4(textureSampleLevel(N3, Vs, ap * .055, 0.));
    let n2 = h4(textureSampleLevel(N3, Vs, ap * .27, 0.));
    let n3 = h4(textureSampleLevel(N3, Vs, ap * 1.37, 0.));
    ${
  full
    ? 'let n4 = h4(textureSampleLevel(N3, Vs, ap * 5.1, 0.));'
    : 'let n4 = saturate((h4(b.y, b.x, 1. - b.y, 1. - b.x) - .5) * 1.5 + .5);' /* the finest grain comes from the relief of the surface itself: dirt settles in it */
}
    let spots = saturate((n1.z + (n3.z - .5) * .3) * 5. - 2.);
    let rag = (n3.x - .5) * .55 + (n4.y - .5) * .35;
    let up = max(hf(N0.y), 0.);
    let side = 1. - abs(hf(N0.y));
    let str = ${
  bare
    ? 'n1.zxyw * .5 + n2.yzwx * .5'
    : 'h4(textureSampleLevel(N3, Vs, vec3f(ap.x * .32, ap.y * .012, ap.z * .32), 0.))'
}; // vertical run-off streaks
    // the ship's own white housings: they age with the room they stand in, by the same rules as walls
    let white = id == 15 && ex > 3.5 && ex < 5.5;
    if (id == 15) {
      let fi = filth * select(hf(1.), hf(.4), ex > 1.5);
      alb = min(ch.rgb * .46, h3(.5)) * mix(1., .32, smoothstep(.38, .82, n2.x * .8 + n3.y * .25) * min(fi, 1.2) *
        spots);
      alb = mix(alb, alb * h3(.6, .5, .3), min(fi, 1.) * .6 * smoothstep(.35, .65, n1.y));
      rough = .3 + n2.y * .3;
      metal = 0.;
      nt = fine.xy * select(hf(0.), hf(1.), ex < 5.5);
      h = .5;
      if (white) {
        let low = hf(smoothstep(.9, 0., fract(ap.y / 4.5) * 4.5));
        let run = side * smoothstep(.46, .68, str.x + (n4.x - .5) * .16) + low * .5 +
          smoothstep(.5, .7, n1.y * .5 + n2.z * .3 + n3.w * .2) * .6;
        let k = min(filth, 1.3);
        alb *= mix(h3(1.), h3(.42, .34, .24), saturate(run * k * .75));
        rough = mix(rough, .8, saturate(run * k * .5));
      }
    }
    if (id == 10) {
      // tiles that have let go, more of them where nobody has cared; never in a repeating pattern
      let c = floor(suv * 8.);
      let k = hf(hash1(vec3f(c, 7.)));
      let far = hf(smoothstep(.35, .9, max(length(gx), length(gy)) * 8.));
      let p = .012 + .06 * min(filth, 1.5) * smoothstep(.35, .7, n1.x);
      let q = h2(abs(fract(suv * 8.) - .5) * 2.);
      let rim = smoothstep(.97, .82, max(q.x, q.y));
      let on = select(hf(0.), hf(1.), k < p) * (1. - far);
      alb = mix(alb, h3(.17, .155, .13) * (.55 + .7 * n4.x) * (.45 + .55 * rim), on);
      nt = mix(nt, (h2(n4.x, n4.y) - .5) * .7, on);
      rough = mix(rough, .93, on);
      h = mix(h, .2, on);
      alb *= 1. + (hf(hash1(vec3f(c, 3.))) - .5) * .2 * (1. - far);
    }
    if (id == 10 && ex > .5) {
      // tiles laid in a pattern: 1 checkers, 2 a dark one now and then, 3 small crosses. Gone before it can shimmer
      let c = floor(suv * 8.);
      let k = i32(ex + .5);
      let m4 = c - floor(c / 4.) * 4.;
      let m2 = floor(c / 2.);
      let ch = m2.x + m2.y - floor((m2.x + m2.y) / 2.) * 2.;
      let o = c + vec2f(0., 2.) * step(4., c.x - floor(c.x / 8.) * 8.);
      let m = o - floor(o / 4.) * 4.;
      let on = select(select(select(0., 1., abs(m.x - 1.) + abs(m.y - 1.) < 1.5), select(0., 1., m4.x + m4.y < .5),
        k == 2), ch, k == 1);
      let mean = select(select(.31, .063, k == 2), .5, k == 1);
      alb *= mix(h3(1.), h3(.3, .31, .33), hf(mix(on, mean,
        smoothstep(.35, .9, max(length(gx), length(gy)) * 8.))));
    }
    if (id == 9) {
      // cloth takes stains from the place it lies in, not from its weave
      let sq = n1.x * .3 + n2.y * .5 + n3.x * .2 - .5;
      let k = min(filth, 1.6) * spots;
      /* here a lot, there hardly any: evenly spread they look like a leopard */ alb *=
        mix(h3(1.), h3(.52, .42, .30), smoothstep(-.02, .18, sq + .05 * k - .06) * .7 * min(k, 1.));
      alb *= mix(h3(1.), h3(.6, .52, .42), smoothstep(.022, .0, abs(sq + .05 * k - .05)) * .6 * min(k, 1.));
    }
    if (id == 23) {
      // wallpaper: ground colour and motif, faded, water-stained, and torn where the damp got behind it
      let k = i32(ex + .5) % 4;
      let pl = ex > 7.5;
      if (pl) {
        nt *= .12;
        h = .55 + n4.x * .1;
      }
      let m = select(select(select(0., a.b, k == 2), a.g, k == 1), a.r, k == 0);
      let c2 = select(ch.rgb * 1.75 + .06, ch.rgb * .42, ex > 3.5);
      alb = mix(ch.rgb, c2, m) * .42 * (.86 + .28 * n2.w);
      let sq = n1.x * .5 + n2.z * .5 - .5 + (n3.x - .5) * .12;
      let ri = smoothstep(.05, .012, abs(sq - .075)) * .8 + smoothstep(.07, .12, sq) * .35;
      alb = mix(alb, alb * h3(.62, .47, .30), ri * min(filth, 1.));
      let tq = n2.x * .5 + n3.y * .32 + n4.x * .18 - .72 + filth * .1 - select(hf(0.), hf(.035), pl);
      let to = smoothstep(.0, .008, tq);
      let rim = smoothstep(-.012, .0, tq) * (1. - smoothstep(.012, .022, tq));
      alb = mix(alb, h3(.27, .24, .19) * (.75 + .5 * n4.y), to);
      alb = mix(alb, h3(.42, .39, .32), rim * select(hf(.8), hf(.25), pl));
      h = mix(h, .2, to);
    }
    // Rust and moss each bring a baked surface of their own. Where they meet moss lies on top, so every dot reads only
    // one of the two (od), further down; rust under moss is plain colour
    var ga = hf(-1.);
    var ra = hf(-1.);
    var rm = hf(0.);
    var flat = hf(0.);
    if (bk || white) {
      let low = hf(smoothstep(1.2, 0., fract(ap.y / 4.5) * 4.5) * .22);
      let gr = (grow + max(mh.z - .52, 0.) * 1.5) * mh.z * 2.;
      ga = gr * (.55 + .6 * up + low) + (n2.y - .5) * 1.0 + (n1.w - .5) * .7 - h * .22 - .30 - clean * .5 +
        (n3.z - .5) * .7 + (n4.w - .5) * .35;
      if (id == 6 || id == 7) { ga = -1.; }
    }
    if (id < 5 || id == 10 || id > 21 || white) {
      if (!white) {
        let grime = clamp((n1.y * .5 + n2.z * .3 + n3.w * .2 - .30) * 1.6 + side * (str.x - .52) * 1.7 + (.4 - h) *
          .7, 0., .9) * min(filth, 1.25);
        alb = mix(alb, alb * h3(.23, .19, .14), grime);
        rough = mix(rough, .75, grime * .6);
      }
      if (id < 5 || white) {
        // rust eats in from the low spots of the paint. On the deck it is trodden flat: wide dark stains, starting from
        // the welds between the plates
        let deck = select(0., smoothstep(.7, .95, hf(N0.y)), id > 2);
        let sq = h2(abs(fract(ap.xz * .5 + .5) - .5) * 2.);
        let weld = min(sq.x, sq.y);
        let seam = smoothstep(.34, .0, weld + (n3.y - .5) * .3);
        if (id == 3 && dist < 16.) {
          let lw = max(.007, length(px.xz) + length(py.xz));
          alb *= 1. - .6 * deck * hf(smoothstep(lw * 1.6, lw * .4, f32(weld)) * (.007 / lw) *
            smoothstep(16., 8., dist));
        }
        flat = deck;
        ra = mix(rust * mh.y * 1.7 + (n2.x - .5) * .9 + (n1.x - .5) * .5 + side * (str.y - .5) * .55 - h * .52 -
          .17 - clean * .55 + rag * 1.55 - select(hf(0.), .07 + clean * .45, white), rust * mh.y * .9 +
          (n1.x - .5) * 1.5 + (n2.x - .5) * 1.1 + (n3.x - .5) * .4 + seam * .3 - h * .22 - .36 - clean * .6, deck);
        rm = smoothstep(mix(.08, -.02, deck), mix(.20, .42, deck), ra);
        ${
  bare
    ? ''
    : `
      let bleed = smoothstep(-.42, .10, ra) * (1. - rm) *
        (side * smoothstep(.44, .64, str.x + (n4.x - .5) * .12) * .85 + .22) * (1. - clean * .8);
      alb *= mix(h3(1.), h3(.66, .43, .27), bleed);
      rough = mix(rough, .8, bleed * .5);
    `
}
      }
      ${
  bare
    ? ''
    : `
      if (!white) {
        let film = smoothstep(.45, .8, n1.z + up * .15) * .55 * min(filth, 1.5);
        alb = mix(alb, h3(.12, .105, .085) * (.7 + n2.y * .6), film * up);
        rough = mix(rough, .92, film * up * .8);
      }
    `
}
    }
    if (id == 22) {
      // wood that has stood damp for years: brown to black, split along the grain, grey and furry where it dried again
      let damp = smoothstep(.05, .42, mh.y) * smoothstep(.2, .7, filth);
      let ro = smoothstep(.40, .60, n1.y * .3 + n2.x * .4 + n3.y * .3 + damp * .26 - .10 + (n4.x - .5) * .12) *
        damp;
      alb *= mix(h3(1.), h3(.50, .40, .30), damp);
      if (ro > .01) {
        let gr = h4(textureSampleLevel(N3, Vs, vec3f(suv.x * 2.6, suv.y * .11, .37), 0.));
        let split = smoothstep(.60, .70, gr.y + (ro - .8) * .16);
        let soft = n2.z * .5 + n3.w * .5;
        let old = mix(h3(.060, .036, .020), h3(.135, .098, .066), smoothstep(.35, .65, gr.x * .6 + soft * .4));
        alb = mix(alb, old * (.65 + .7 * h), ro * .88);
        alb = mix(alb, h3(.014, .013, .010), smoothstep(.54, .66, soft + (n4.y - .5) * .2) * ro * .7);
        alb *= 1. - split * ro * .8;
        nt *= 1. + ro * .5;
        rough = mix(rough, .93, ro);
        h -= split * ro * .4;
      }
    }
    ${
  bare
    ? ''
    : `
      if (filth > 1.1 && bk) {
        let gz = smoothstep(.42, .62, n1.x * .6 + n2.y * .5 + side * (str.w - .5) * .8 + (.3 - h) * .3) *
          (filth - 1.1) * 1.3;
        alb = mix(alb, h3(.055, .036, .014) * (.6 + n3.x), min(gz, .85));
        rough = mix(rough, .22, gz * .9);
        metal *= 1. - min(gz, 1.);
      }
    `
}
    // living layer: height-blended moss or wet flesh, following the same field the plants were seeded from
    var gm = hf(0.);
    if (rm > .01 || ga > .02) {
      let mossy = ga > .02;
      let od = select(2, select(6, 7, flesh), mossy);
      let os = select(.8, select(1.6, 1.3, flesh), mossy);
      // one tile of moss, but every patch of ground takes another piece of it, or the clumps line up in rows. The
      // patches have ragged edges, so no seam shows
      let pi = floor((n1.y * .6 + n2.x * .4) * 9. + (n3.x - .5) * 1.6 + (n4.x - .5) * .8);
      let ps = suv * os + select(vec2f(.37), sin(vec2f(3.1, 7.3) * f32(pi)) * 5., mossy);
      let o1 = h4(textureSampleGrad(A, As, ps, od, gx * os, gy * os));
      let o2 = ${bare ? 'h4(.5, .5, .9, 0.)' : 'h4(textureSampleGrad(B, As, ps, od, gx * os, gy * os))'};
      if (rm > .01) {
        let edge = rm * (1. - rm) * 4. * (1. - flat);
        let r1 = select(o1.rgb, h3(.169, .067, .027) * (.6 + .8 * n4.x), mossy);
        let rc = max(r1, h3(.034, .019, .010)) * mix(h3(1.9, 1.5, 1.25), h3(1.45, 1.05, .85),
          smoothstep(.15, .75, ra + (n4.y - .5) * .5));
        alb = mix(alb, mix(rc, rc * h3(.50, .44, .40), flat), rm * (.86 + .14 * h) * (1. - flat * .22)) *
          (1. - edge * .18);
        rough = mix(rough, select(o2.z, hf(.92), mossy), rm);
        metal *= 1. - rm;
        if (!mossy) {
          nt = mix(nt, o2.xy * 2. - 1., rm * (1. - flat * .7));
          h = mix(h, o1.a, rm * (1. - flat));
        }
      }
      if (mossy) {
        // lusher here, drier there
        let tone = select(mix(h3(.66, .78, .76), h3(1.17, 1.1, .95), smoothstep(.3, .7, n2.z * .55 + n1.z * .45)),
          h3(1.), flesh);
        gm = smoothstep(.0, .35, ga * 1.6 + o1.a * .5 - .28);
        alb = mix(alb * (1. - .45 * smoothstep(-.12, .04, ga) * (1. - gm)), o1.rgb * tone, gm);
        nt = mix(nt, o2.xy * 2. - 1., gm);
        rough = mix(rough, o2.z, gm);
        metal *= 1. - gm;
        h = mix(h, o1.a, gm);
        trans = gm * .25;
      }
    }
    if (id == 6 || id == 7) { trans = .3; }
    if (id == 9 && abs(ex - 3.) < .5) {
      trans = .6;
    } // one layer of cloth on a line: light comes through
    // water: pooled on floors, weeping down walls
    var pud = hf(0.);
    let soak = saturate(1. - ch.a * 2.86); // nothing is shaded below .4: what is less stands in water
    if (bk) {
      pud = smoothstep(.50, .60, wet * .5 + n1.x * .55 + (n2.w - .5) * .16 - h * .16 - .04) *
        smoothstep(.9, .99, hf(N0.y)) * (1. - gm * .7);
      pud = max(pud, smoothstep(.18, .42, soak - h * .16 + (n1.x - .5) * .5)); // a puddle of its own (leak.js)
      let weep = wet * side * smoothstep(.45, .62, str.z) * .8;
      let w = max(pud, weep);
      rough = mix(rough, select(hf(.05), hf(.62), id == 24), w);
      alb *= 1. - .5 * max(w, wet * .4) - .22 * soak * pud;
      nt *= 1. - pud * .93;
      metal *= 1. - pud;
    }
    let nl = length(nt);
    if (nl > .95) { nt *= .95 / nl; }
    var N = normalize(T * f32(nt.x) + Bt * f32(nt.y) + N0 * f32(sqrt(max(1. - dot(nt, nt), .05))));
    if (pud > .3) {
      let t = time * .7;
      let w = textureSampleLevel(N3, Vs, vec3f(ap.x * .5, t * .2, ap.z * .5), 0.).xy - .5;
      N = normalize(N + vec3f(w.x, 0., w.y) * .02);
    }
`
