// Things that are more than a painted surface: leaves, screens, lamps, mirrors, fur, eyes, paper, water and signs.
// A piece of the surface shader (uber in lib.js), after the look (src/looks) and before the light. It paints over what the look gave,
// and tells the light what is unusual about this dot: shine, mirrors, shows, eyes.
// full, water: with the big effects, and with water, see uber()
export const SPECIAL = (full, water, bare) => /* wgsl */ `
    var skinpool = hf(0.);
    if (id == 12) {
      // leaf
      let v = hf(abs(uv.x - .5) * 2.);
      let vein = smoothstep(.12, .0, v) + .5 * hf(smoothstep(.35, .0, abs(fract(uv.y * 7. + f32(v) * 1.6) - .5)));
      alb = ch.rgb * h3(.17, .21, .12) * (.7 + .5 * n2.x + vein * .35);
      alb = mix(alb, h3(.13, .085, .03), smoothstep(.55, 1., mh.y * .8 + n2.y * .5 * v + hf(uv.y) * .2 - .1));
      rough = .42;
      metal = 0.;
      trans = .8;
      N = N0;
      if (dot(N, V) < 0.) { N = -N; }
    }
    ${
  full
    ? `
      else if (id == 13) {
        // CRT
        let hue = floor(ex / 32.);
        let mode = ex - hue * 32.;
        // the last kind has colours of its own, that go by lines
        let bands = .55 + .45 * cos(6.2832 * (floor(uv.y * 11.) * .37 + vec3f(0., .33, .67)));
        let ph = select(select(select(vec3f(.10, 1., .30), vec3f(1., .52, .1), hue > .5), vec3f(.6, .85, 1.),
          hue > 1.5), bands, hue > 2.5);
        if (mode > 15.5) {
          let li = .72 + .28 * sin(uv.y * 520.);
          let ed = 1. - pow(max(abs(uv.x - .5), abs(uv.y - .5)) * 2., 9.);
          emis = h3((ph * crt(mode - 16., uv, time, floor(ap.x * .5) + floor(ap.z * .5) * 7.) * 2.2 * li + ph *
            .03) * max(ed, 0.) * power * (.93 + .07 * sin(time * 53.)));
        } else if (ex > .5) {
          let ex0 = ex;
          let ex = mode;
          let cell = vec2f(ex % 4., floor(ex / 4.));
          let roll = fract(time * .13 + ex * .37);
          let jit = select(0., .012 * sin(time * 40. + uv.y * 30.), hash1(vec3f(floor(time * 7.), ex, 1.)) > .965);
          let su = clamp(vec2f(uv.x + jit, uv.y), vec2f(.005), vec2f(.995));
          let s = textureSampleLevel(atlas, Ats, (cell + su) / vec2f(4., 10.), 0.).r;
          let line = .72 + .28 * sin(uv.y * 520.);
          let e = 1. - pow(max(abs(uv.x - .5), abs(uv.y - .5)) * 2., 9.);
          emis = h3((ph * s * 2.6 * line + ph * .045 * (1. + smoothstep(.1, .0, abs(uv.y - roll)))) * e * power *
            (.93 + .07 * sin(time * 53.)));
        }
        alb = h3(.012, .016, .014) + n2.x * .02;
        rough = .12 + smoothstep(.45, .7, n2.y) * .4;
        metal = 0.;
        N = N0;
      } else if (id == 14) {
        let s = flick(ex, time) * power;
        emis = h3(pow(col.rgb, vec3f(1.4)) * s * 7. * (.6 + .4 * dot(N0, V)));
        alb = ch.rgb * .35 + .04;
        rough = .25;
        metal = 0.;
        N = N0;
      }
    `
    : ''
} ${
  full
    ? `
      else if (id == 15) {
        N = N0;
        if (ex > 6.5) {
          // the inside of a planetarium's dome: smooth plaster, and whatever is thrown on it
          let sm = hf(max(smoothstep(.485, .497, abs(fract(uv.x * 24.) - .5)),
            smoothstep(.49, .4975, abs(fract(uv.y * 6.) - .5))));
          let st = smoothstep(.52, .78, n1.x * .5 + n2.y * .3 + n3.x * .1 + filth * .14);
          let k9 = (1. - .22 * sm) * (1. - .24 * st);
          emis = h3(sky9(N3, Vs, wp)) * k9;
          alb = h3(.30, .29, .27) * k9;
          rough = .7;
        } else if (ex > 5.5) {
          // a mirror, losing its silver from the edges and wherever damp got in
          let old = smoothstep(.56, .74, n1.x * .5 + n2.y * .38 + filth * .14);
          let film = smoothstep(.35, .8, n3.x * .5 + n1.w * .5) * .5;
          emis = h3(mirr(vox, Vs, sh0, sh1, sh2, wp, N0, reflect(-V, N0), ign(frag.xy))) * h3(.74, .80, .77) *
            (1. - old * .85) * (1. - film * .3);
          alb = mix(h3(.006 + film * .02), h3(.055, .045, .03), old);
          rough = .36;
        }
      } else if (id == 16) {
        alb = ch.rgb * .085 * (.35 + 1.1 * n4.x) * (.6 + .8 * hf(smoothstep(-.6, .6, -N0.y)));
        rough = .75;
        trans = .15;
        metal = 0.;
        if (ex > 1.5) {
          // skin stretched over sinew: strands run along the limbs, veins, a damp shine
          let st = h4(textureSampleLevel(N3, Vs, ap * vec3f(3.7, .42, 3.7) + .3, 0.));
          let ve = smoothstep(.045, .0, abs(st.z - .5)) * smoothstep(.4, .6, n3.w);
          alb = ch.rgb * .085 * mix(.35, 1.5, st.x) * (.55 + .9 * n3.y) * (1. - ve * .55);
          alb = mix(alb, alb * h3(1.05, .62, .56), smoothstep(.45, .7, n2.x * .6 + n3.x * .4));
          rough = .4 + .35 * n3.z;
          trans = .05;
          let sn = vec3f(h3(st.x - .5, (n3.y - .5) * .35, st.y - .5) * .95);
          N = normalize(N0 + sn - N0 * dot(sn, N0));
          h = st.x;
        }
      } else if (id == 17) {
        let fr = 1. - max(dot(N0, V), 0.);
        let pulse = .75 + .25 * sin(time * .9 + ap.x * 2. + ap.z * 3.);
        let br = max(col.r, max(col.g, col.b));
        emis = h3(col.rgb * col.rgb * 2.4 * pulse * (1.1 - fr * .8) * (.5 + f32(n2.x)) * smoothstep(.1, .3, br));
        if (ex > 30.) {
          emis = h3(col.rgb * (1.4 + 1.2 * textureSampleLevel(N3, Vs,
            vec3f(ap.x * .1, ap.y * .06 - time * .03, ap.z * .1), 0.).x) * 5. * (.6 + .4 * power));
        }
        alb = ch.rgb * .3 + .015;
        rough = .15;
        metal = 0.;
        N = N0;
      } else if (id == 18) {
        alb = h3(.01);
        rough = .05;
        metal = 0.;
        N = N0;
      } else if (id == 19) {
        let cell = vec2f(ex % 4., floor(ex / 4.) + 4.);
        let own = ex > 39.;
        let k = select(vec2f(.25, .1), vec2f(1.), own);
        let s = h3(textureSampleGrad(atlas, Ats, select((cell + clamp(fract(uv), vec2f(.012), vec2f(.988))) * k,
          uv, own), ux * k, uy * k).rgb);
        alb = s * s * ch.rgb * .75 * mix(1., .35, smoothstep(.45, .75, n2.x));
        rough = .85;
        metal = 0.;
        let mould = saturate(mh.z * 3.2 - .15) * smoothstep(.3, .9, filth);
        if (mould > 0.) {
          alb *= mix(h3(1.), h3(.70, .56, .34), mould * smoothstep(.30, .62, n2.y * .6 + n3.x * .4));
          alb = mix(alb, h3(.045, .05, .025), mould * smoothstep(.60, .74, n3.y * .55 + n4.x * .3 + n2.z * .25));
        }
        /* paper in a damp room: yellow, then speckled */ if (gm > 0.) {
          alb = mix(alb, h3(.05, .07, .02), gm);
        }
      }
    `
    : ''
} ${
  water
    ? `
      if (id == 21) {
        // standing water: black, with a skin of dust, rings under every drip and around your legs
        let n1W = vec4f(n1);
        let n2W = vec4f(n2);
        let n3W = vec4f(n3);
        let n4W = vec4f(n4);
        let filthW = f32(filth);
        let growW = f32(grow);
        var albW = vec3f(0.);
        var roughW = 0.;
        var emisW = vec3f(0.);
        let t = time;
        let w1 = textureSampleLevel(N3, Vs, vec3f(ap.x * .21, t * .035, ap.z * .21), 0.).xy - .5;
        let w2 = textureSampleLevel(N3, Vs, vec3f(ap.z * .8, t * .09, ap.x * .8), 0.).zw - .5;
        var s = w1 * .035 + w2 * .02;
        let me = wp.xz - cam.xz;
        let md = max(length(me), .05);
        let wade = gl(22).w;
        s += me / md * cos(md * 17. - t * 9.) * exp(-md * 1.15) * .22 * (wade + .06);
        for (var k = 0; k < 2; k++) {
          let g2 = ap.xz * .42 + f32(k) * 7.37;
          let ce = floor(g2);
          let ph = t * .33 + hash1(vec3f(ce, 3.));
          let o = vec2f(hash1(vec3f(ce, floor(ph))), hash1(vec3f(ce, floor(ph) + 41.))) * .5 + .25;
          let v = (fract(g2) - o) / .42;
          let r = length(v) + .001;
          let a = fract(ph);
          let b = r - a * 1.1;
          s += v / r * sin(b * 42.) * exp(-b * b * 90.) * .16 * (1. - a) * smoothstep(1.05, .5, r);
        }
        let skin = smoothstep(.5, .85, n1W.x * .6 + n2W.y * .34 + n3W.z * .14) * .6;
        albW = mix(vec3f(.010, .014, .012), mix(vec3f(.075, .066, .045), vec3f(.05, .075, .022), saturate(growW)),
          skin * .55);
        roughW = mix(.045, .2, skin);
        metal = 0.;
        h = 1.;
        trans = 0.;
        N = normalize(vec3f(-s.x * (1. - skin * .6), 1., -s.y * (1. - skin * .6)));
        if (ex > 131.5) {
          let w9 = ${
      full
        ? 'aqua(N3, Vs, ex, uv - 10., fract(ap.y / 4.5) * 4.5 - 1.45, -V, N0, time, saturate(filthW - .55), tank(wp.xz - uv + 10., ap.y, time))'
        : 'vec3f(0.)'
    };
          let ed = smoothstep(.62, .80, n1W.x * .45 + n2W.y * .4 + (abs(fract(ap.y / 4.5) * 4.5 - 1.45) / .85) *
            .34 + filthW * .10 - .10);
          emisW = w9 * power * (1. - ed * .9);
          albW = mix(vec3f(.004), vec3f(.03, .05, .012), ed);
          roughW = .03;
          N = N0;
          skinpool = 1.;
        } else if (ex > 1.5) {
          // a swimming pool: clear. The eye goes on through the surface to the tiles. ex carries its size and whether
          // it is lit; uv is metres from the middle, plus ten
          let k = i32(ex + .5) - 2;
          let hs = vec2f(f32((k / 2) % 8), f32(k / 16)) * .5 + 2.;
          N = normalize(vec3f(-s.x * .7, 1., -s.y * .7));
          let rf = refract(-V, N, .75);
          let q0 = uv - 10.;
          let tx = (sign(rf.x) * hs.x - q0.x) / select(rf.x, 1e-4, abs(rf.x) < 1e-4);
          let tz = (sign(rf.z) * hs.y - q0.y) / select(rf.z, 1e-4, abs(rf.z) < 1e-4);
          let tb = .95 / max(-rf.y, .05);
          let tm = max(min(min(tx, tz), tb), 0.);
          let hp = vec3f(q0.x, 0., q0.y) + rf * tm;
          let fl = tb <= min(tx, tz);
          let g3 = select(select(hp.xy, hp.zy, tx < tz), hp.xz, fl) * 5.;
          let lw = .035 + tm * .012;
          let gl3 = abs(fract(g3) - .5);
          let gr3 = smoothstep(.5 - lw * 1.6, .5 - lw * .5, max(gl3.x, gl3.y));
          let hv = hash1(vec3f(floor(g3), 7.));
          var tc = mix(vec3f(.42, .62, .64), vec3f(.30, .55, .60), hv);
          tc = mix(tc, vec3f(.55, .60, .58), gr3 * .8);
          let ln = select(abs(fract((select(hp.x, hp.z, hs.x > hs.y)) / 1.5 + .5) - .5) * 1.5, 1., !fl);
          tc = mix(tc, vec3f(.04, .10, .20), smoothstep(.13, .11, ln));
          let c1a = textureSampleLevel(N3, Vs, vec3f(hp.x * .42 + t * .02, t * .05, hp.z * .42), 0.).x;
          let c2a = textureSampleLevel(N3, Vs, vec3f(hp.z * .55, t * .06 + .4, hp.x * .55 - t * .02), 0.).y;
          let ca3 = pow(1. - min(abs(c1a - c2a) * 5., 1.), 5.);
          let mu = smoothstep(.25, .8, filthW);
          let at3 = exp(-tm * mix(vec3f(.55, .10, .08), vec3f(3.4, 2.3, 3.1), mu));
          tc = mix(tc * mix(1., .6 + .4 * n1W.x, mu), vec3f(.055, .085, .038), mu * .3) * at3 +
            vec3f(.040, .060, .022) * (1. - at3) * mu * (.7 + .6 * n2W.x);
          if ((k & 1) == 1) {
            emisW = tc * vec3f(.55, 1., 1.) * (.55 + ca3 * 1.5) * power;
            albW = tc * .3;
          } else {
            albW = tc * mix(.42, 1., mu);
          }
          roughW = .03;
          skinpool = 1.;
          let scum = smoothstep(.55, .66, n1W.x * .45 + n2W.y * .35 + n3W.z * .2 + (n4W.x - .5) * .1 +
            saturate(growW) * .05) * mu;
          albW = mix(albW, vec3f(.075, .105, .030) * (.5 + n4W.y), scum * .9);
          emisW *= 1. - scum * .85;
          roughW = mix(roughW, .7, scum);
          N = normalize(mix(N, N0, scum));
        }
        alb = h3(albW);
        rough = hf(roughW);
        emis = h3(emisW);
      }
    `
    : ''
}
    ${
  full
    ? `
      if (id == 20) {
        // signs: enamel, printed letters, some lit from inside
        let ink = hf(textureSampleGrad(atlas, Ats, uv, ux${bare ? ' * .5' : ''}, uy${bare ? ' * .5' : ''}).r);
        let dark = ex > .5 && ex < 1.5;
        let wear = smoothstep(.4, .86, n2.x * .7 + n3.y * .4) * min(filth, 1.2) * (.3 + .7 * spots);
        let c = select(h3(.62, .6, .52), h3(.02), dark);
        alb = mix(ch.rgb, c, ink * (1. - wear * .5)) * (1. - wear * .6);
        rough = .5;
        metal = 0.;
        N = N0;
        emis = select(h3(.5, .5, .4) * .022, h3(1., .93, .75) * .55 * hf(power), ex > 1.5) * ink * (1. - wear * .5);
        if (ex > 1.5) { emis += ch.rgb * .12 * hf(power); }
        if (dark) { emis = h3(0.); }
      }
    `
    : ''
}
    // how much it shines when seen straight on: water less than paint, the glass of an aquarium more
    let shine = hf(select(.04, select(.17, .03, skinpool > .5), id == 21));
    let mirrors = q > .5 || id == 21;
    let shows = id == 13 && ex > .5; // a lit screen does not mirror its own light
    let eyes = id == 18; // they throw the flashlight back
`
