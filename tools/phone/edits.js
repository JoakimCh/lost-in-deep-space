// Versions of the surface shader for tools/phone, in sets. Every edit works on the finished WGSL, inside uber() only;
// text that is no longer there is reported, never skipped in silence
const cut = (c, a, b, r = '') => {
  const i = c.indexOf(a)
  if (i < 0) throw new Error('no ' + a.slice(0, 40))
  const j = c.indexOf(b, i + 1)
  if (j < 0) throw new Error('no end ' + b.slice(0, 40))
  return c.slice(0, i) + r + c.slice(j)
}

const rep = (c, a, b) => {
  if (!c.includes(a)) throw new Error('no ' + a.slice(0, 50))
  return c.split(a).join(b)
}

const calls = (c, fn, f) => {
  let o = ''
  let i = 0
  for (;;) {
    const j = c.indexOf(fn + '(', i)
    if (j < 0) return o + c.slice(i)
    let d = 0
    let k = j + fn.length
    let s = k + 1
    let A = []
    for (;; k++) {
      const x = c[k]
      if (x === '(') {
        d++
      } else if (x === ')') {
        if (--d === 0) {
          A.push(c.slice(s, k))
          break
        }
      } else if (x === ',' && d === 1) {
        A.push(c.slice(s, k))
        s = k + 1
      }
    }
    o += c.slice(i, j) + f(A.map(x => x.trim()))
    i = k + 1
  }
}

const FAKE = '(vec4f(.5) + ap.xyzx * 1e-4)'

const inU = (c, f) => {
  const i = Math.max(0, c.indexOf('fn uber'))
  return c.slice(0, i) + f(c.slice(i))
}

const N = k => `textureSampleLevel(N3, Vs, ap * ${k}, 0.)`
const STR = 'textureSampleLevel(N3, Vs, vec3f(ap.x * .32, ap.y * .012, ap.z * .32), 0.)'
const control = { 'control (same shader)': c => c + '\n// the same\n' }

const parts = { ...control,
  'flat colour': c =>
    rep(c, '  // cotangent frame', '  if (dist > -1.) { return vec4f(col.rgb * .05, 1.); }\n  // cotangent frame'),
  'no pattern noise': c => [N('.055'), N('.27'), N('1.37'), STR].reduce((t, x) => rep(t, x, FAKE), c),
  'no dirt and rust': c => cut(c, '  if (id < 5 || id == 10 || id > 21 || white) {', '  // living layer'),
  'no moss': c =>
    rep(rep(c, 'if (rm > .01 || ga > .02) {', 'if (rm > .01) {'), 'let mossy = ga > .02;', 'let mossy = false;'),
  'no special materials': c => cut(c, '  if (id == 12) { // leaf', '  alb = min(alb, h3(.62))'),
  'no baked textures': c =>
    ['A', 'B'].reduce(
      (t, x) =>
        rep(t, `h4(textureSampleGrad(${x}, As, suv, layer, gx, gy)); ${x === 'A' ? 'var b' : ''}`.trimEnd(),
          `h4(${FAKE}); ${x === 'A' ? 'var b' : ''}`.trimEnd()),
      c
    ), 'no lamps': c => cut(c, '  for (var i = 0; i < nd; i++) {', '  // flashlight'),
  'no flashlight': c => cut(c, '  let fp = gl(1);', '  Lo += l3(emis);'), 'no bounced light': c =>
    rep(
      ['0', '1', '2'].reduce((t, k) =>
        rep(t, `let c${k} = textureSampleLevel(sh${k}, Vs, sp, 0.);`, `let c${k} = (vec4f(.05) + sp.xyzx * 1e-4);`), c),
      'textureSampleLevel(vox, Vs, (wp + N0 * .42) / WIN, 0.).a',
      '.3'
    ), 'no reflections': c => cut(c, '  if (ro < .35 && (q > .5', '  let ab = vec4f('),
  'no fog': c =>
    rep(c, 'let fg = textureSampleLevel(fog, Fs, vec3f(frag.xy / g7.xy, fz), 0.);',
      'let fg = vec4f(.01, .01, .01, .9 + fz * 1e-4);'),
  'unused detail code out': c =>
    cut(cut(c, '  if (near) {', '  var a = h4('), '  if (q > .5 && dist < 5.', '  let flesh = dirt') }

// the pattern noise: first each read by itself, then ways to get the same with less
const noise = { ...control, 'no n1 (.055)': c => rep(c, N('.055'), FAKE), 'no n2 (.27)': c => rep(c, N('.27'), FAKE),
  'no n3 (1.37)': c => rep(c, N('1.37'), FAKE), 'no str': c => rep(c, STR, FAKE) }
// the special materials still in the shader everything uses (5.1: only the big shader still reads that noise)
const end = '  alb = min(alb, h3(.62))'
const isFull = c => c.includes('id == 13) { // CRT')
const special = { ...control, 'leaves out': c => isFull(c) ? c : cut(c, '  if (id == 12) { // leaf', end) }
// dirt, rust and moss, piece by piece.
const over = T => `textureSampleGrad(${T}, As, ps, od, gx * os, gy * os)`

const dirt = {
  ...control,
  'rust out': c => cut(c, '    if (id < 5 || white) { // rust eats', '    if (!white) { let film ='),
  'rust and moss without their surfaces': c => [over('A'), over('B')].reduce((t, x) => rep(t, x, FAKE), c),
  'neither rust nor moss laid on': c => cut(c, '  if (rm > .01 || ga > .02) {', '  if (id == 6 || id == 7) { trans'),
  'white housings do not age': c => rep(c, 'let white = id == 15 && ex > 3.5 && ex < 5.5;', 'let white = false;')
}

const small = {
  ...control,
  'wood does not rot': c => cut(c, '  if (id == 22) { // wood', '  if (filth > 1.1'),
  'no wallpaper': c => cut(c, '  if (id == 23) { // wallpaper', '  // Rust and moss each'),
  'no stains on cloth': c => cut(c, '  if (id == 9) { // cloth', '  if (id == 23)'),
  'plain tiles': c => cut(c, '  if (id == 10) { // tiles', '  if (id == 9)'),
  'no grease': c => cut(c, '  if (filth > 1.1 && bk)', '  // living layer'),
  'no film': c => cut(c, '    if (!white) { let film = smoothstep(.45', '  }\n'),
  'no puddles': c => cut(c, '  if (bk) {\n    pud =', '  let nl = length'),
  'all these': c =>
    cut(
      cut(cut(c, '  if (id == 10) { // tiles', '  // Rust and moss each'), '  if (id == 22) { // wood',
        '  // living layer'),
      '  if (bk) {\n    pud =',
      '  let nl = length'
    )
}

// src/render/lib.js as it is on this computer, against the published one
const body = (c, size, wet, after = x => x) => {
  const isFull = c.includes('fn sky9')
  const i = c.indexOf('fn uber')
  const k = c.indexOf('\n}', i) + 2
  const t = after(isFull ? MINE.full : wet ? MINE.wet : MINE.plain).trim()
  return (size ? 'enable f16;\n' : '') + c.slice(0, i).replace(/^alias [hl]f.*$/gm, '') + MINE.small[size] + '\n' + t +
    c.slice(k)
}

const raw = MINE && { ...control, 'this folder, 32-bit': c => body(c, 0), 'this folder, 16-bit': c => body(c, 2) }
// bump mapping and the size of the baked textures. A smaller one is imitated by reading the smaller copy that each
// texture carries with it anyway
const FLAT = c =>
  rep(c, 'var N = normalize(T * f32(nt.x) + Bt * f32(nt.y) + N0 * f32(sqrt(max(1. - dot(nt, nt), .05))));',
    'var N = N0;')
const less = n => c =>
  rep(c, 'let gx = ux * us; let gy = uy * us;', `let gx = ux * us * ${n}.; let gy = uy * us * ${n}.;`)
const bare = c => cut(cut(c, '  if (near) {', '  var a = h4('), '  if (q > .5 && dist < 5.', '  let flesh = dirt')
const relief = { ...control, 'no bump mapping': FLAT, 'no bump, no detail code': c => bare(FLAT(c)),
  'textures half size': less(2), 'textures a quarter': less(4), 'textures an eighth': less(8) }
// what is not in the surface shader itself: how things are drawn, and the work done for every corner of every triangle
const FIELDV = c => c.replace(/(fn field[^{]*\{)[^}]*\}/, '$1 return vec3f(.45) + p * 1e-6; }')
const corners = { ...control, 'dirt pattern not read in the corners': Object.assign(c => c, { vertex: FIELDV }) }

if (SET === 'corners') {
  window.SWITCH = { 'drawn once (no depth first)': on => {
    G.renderer.picture.once = on
  } }
}

// the same picture with less work
const LOOP0 = '  for (var i = 0; i < nd; i++) {'
const LOOP1 = '  // flashlight'
const SLOTN =
  +(/let sn = vec3f\(textureDimensions\(shade\)\) \/ vec3f\(1\., 1\., (\d+)\.\)/.exec([...__P.code()][0]) || [])[1]
const HEAD = '  let a2L = al * al; let sdL = vec3f(textureDimensions(shade)); let snL = sdL / vec3f(1., 1., ' + SLOTN +
  '.); let isL = 1. / sdL; let wq = wp + N0 * .3; let F0L = vec3f(F0); let difL = vec3f(dif); let capL = mix(40., 4., smoothstep(.01, .06, al)); let nvL = 2. * nv; let traL = f32(tra) * .6;\n'
const GGX =
  'let H = normalize(V + L); let nh = max(dot(N, H), 0.); let ml = max(nl, .001); let dn = nh * nh * (a2L - 1.) + 1.; let vh = 1. - max(dot(V, H), 0.); let vh2 = vh * vh; let sp1 = min(a2L / (3.14159 * dn * dn + 1e-6) * .5 / mix(nvL * ml, ml + nv, al) * (F0L + (1. - F0L) * (vh2 * vh2 * vh)), vec3f(capL));'

const lamp = order =>
  '  for (var i = 0; i < nd; i++) {\n    let k = 24 + i * 4; ' + order + `
    let L = d * inverseSqrt(d2); let nl = dot(N, L); let tr = traL * max(-nl, 0.); if (nl <= 0. && tr <= 0.) { continue; }
    let q2 = d2 / (r * r); let w = 1. - q2 * q2; var E = l1.rgb * (l0.w * hi4.w * w * w / (d2 + .12)); let sq = clamp((wq - lo) / (hi - lo) * snL, vec3f(.5), snL - .5); let sv = textureSampleLevel(shade, Vs, (sq + vec3f(0., 0., lo4.w * snL.z)) * isL, 0.).rg; let e2 = min(wp.xz - lo.xz, hi.xz - wp.xz); E *= mix(1., sv.r, win) * select(sv.g, 1., min(e2.x, e2.y) > .5);
    if (nl <= 0.) { Lo += l3(min(E * difL * tr, vec3f(4000.))); continue; }
    ${GGX}
    Lo += l3(min(E * nl * (difL + sp1), vec3f(4000.)));
  }
`

const BOX =
  'let lo4 = gl(k + 2); let lo = lo4.xyz; let hi4 = gl(k + 3); let hi = hi4.xyz; if (hi4.w <= 0. || any(wp < lo) || any(wp > hi)) { continue; }'
const BALL =
  'let l0 = gl(k); let l1 = gl(k + 1); let d = l0.xyz - wp; let d2 = dot(d, d); let r = l1.w; if (d2 > r * r || (id == 13 && ex > .5 && d2 < .5)) { continue; }'
const lamps1 = c => cut(c, LOOP0, LOOP1, HEAD + lamp(BOX + ' ' + BALL))
const lamps2 = c => cut(c, LOOP0, LOOP1, HEAD + lamp(BALL + ' ' + BOX))
const lean = { ...control, 'lamps, leaner': lamps1, 'lamps, leaner, ball before box': lamps2,
  'tables as constants': c =>
    rep(rep(c, 'var LMAP = array', 'const LMAP = array'), 'var USC = array', 'const USC = array') }
// the lamp loop taken apart, and ways to keep fewer numbers in hand while it runs
const LG = 'max(nl, 0.) * ggx(N, V, L, al, vec3f(F0), nv)'
const SH = c =>
  c.replace(/let sv = textureSampleLevel\(shade, Vs, [^;]*;/, 'let sv = vec4f(.9, 1., 1., 1.) + sq.xyzx * 1e-6;')

const first = c => { // everything else that shines goes before the lamps, so its numbers are done with
  const i = c.indexOf('    let bp = gl(3);')
  const j = c.indexOf('\n', i)
  const bounce = c.slice(i, j)
  const e = '  Lo += l3(emis);\n'
  if (i < 0 || !c.includes(e)) throw new Error('no bounce')
  let t = c.slice(0, i) + c.slice(j + 1)
  t = t.replace(e, '')
  return rep(t, '  // lamps\n', '  // lamps\n  Lo += l3(emis); if (gl(1).w > 0.) {\n' + bounce + '\n  }\n')
}

const flashFirst = c => {
  const a = c.indexOf(LOOP1)
  const b = c.indexOf('  let z = dot(wp - cam', a)
  const f = c.slice(a, b)
  const t = c.slice(0, a) + c.slice(b)
  return rep(t, LOOP0, f + LOOP0)
}

const lamps = {
  ...control,
  'lamps without gloss': c => rep(c, ' + ' + LG, ''),
  'lamps without shadows': SH,
  'only one lamp': c => rep(c, 'let nd = i32(gl(20).y);', 'let nd = min(1, i32(gl(20).y));'),
  'rest of the light first': first,
  'flashlight first too': c => flashFirst(first(c)),
  'gloss from the first lamp only': c => rep(c, LG, 'select(vec3f(0.), ' + LG + ', i == 0)')
}

// the light worked out in small numbers too: directions, falloff, gloss. Places and distances stay at 32 bits
const GL16 =
  `fn gloss16(n: l3, v: l3, l: l3, a: lf, F0: l3, nv: lf, nl0: lf, top: lf) -> l3 { let hh = normalize(v + l); let nh = max(dot(n, hh), 0.); let nl = max(nl0, .001); let c = cross(n, hh) * 8.; let a8 = a * 8.; let t = a8 * 8. / max(dot(c, c) + a8 * a8 * nh * nh, .001);
  let x = 1. - max(dot(v, hh), 0.); let x2 = x * x; return min(min(t * t * .3183 * .5 / max(mix(2. * nl * nv, nl + nv, a), .0005), 4000.) * (F0 + (1. - F0) * x2 * x2 * x), l3(top)); }
fn sh16(a: l4, b: l4, c: l4, d: l3, k: lf) -> l3 { let v = l4(1., d * k); return max(l3(dot(a, v), dot(b, v), dot(c, v)), l3(0.)); }
fn spec16(a: l4, b: l4, c: l4, d: l3, k: lf) -> l3 { let W = l3(.3, .59, .11); let m = max(l3(a.x, b.x, c.x), l3(0.)); let v = a.yzw * W.x + b.yzw * W.y + c.yzw * W.z; return m * max(1. + k * dot(v, d) / max(dot(m, W), .0002), 0.); }
`

const small16 = c => c.replace(/fn uber\s*\(/, x => GL16 + x)

const ambient = c => {
  let t = cut(c, '  let sp = (wp + N0 * .34) / WIN;', '  // ambient specular',
    `  let nn = l3(N); let vv = l3(V); let sp = (wp + N0 * .34) / WIN; let s0 = textureSampleLevel(sh0, Vs, sp, 0.); let s1 = textureSampleLevel(sh1, Vs, sp, 0.); let s2 = textureSampleLevel(sh2, Vs, sp, 0.); let c0 = l4(s0); let c1 = l4(s1); let c2 = l4(s2); let wn = lf(win); ` +
      c.slice(c.indexOf('var sky = gl(22).rgb;'), c.indexOf('\n  let irr =')) + `
  let sk = l3(sky); let irr = mix(sk * (.6 + .4 * nn.y), sh16(c0, c1, c2, nn, 2.), wn) + l3(g6.y * vec3f(.72, .95, 1.1)) * (.55 + .45 * nn.y + .25 * nn.x);
  Lo += dif * irr * occ; if (tra > 0.) { Lo += dif * tra * .7 * mix(sk, sh16(c0, c1, c2, -nn, 2.), wn); }
`)
  return rep(t, 'var spec = mix(sky, shSpec(c0, c1, c2, R, mix(2.6, 1., ro)), win);',
    'var spec = vec3f(mix(sk, spec16(c0, c1, c2, l3(R), mix(2.6, 1., lf(ro))), wn));')
}

const loop16 = c =>
  cut(c, LOOP0, LOOP1,
    `  let n6 = l3(N); let v6 = l3(V); let a6 = lf(al); let nv6 = lf(nv); let top = mix(lf(40.), 4., smoothstep(.01, .06, a6)); let w6 = lf(win);
  for (var i = 0; i < nd; i++) {
    let k = 24 + i * 4; let lo4 = gl(k + 2); let lo = lo4.xyz; let hi4 = gl(k + 3); let hi = hi4.xyz; if (hi4.w <= 0. || any(wp < lo) || any(wp > hi)) { continue; }
    let l0 = gl(k); let l1 = gl(k + 1); let d = l0.xyz - wp; let d2 = dot(d, d); let r2 = l1.w * l1.w; if (d2 > r2 || (id == 13 && ex > .5 && d2 < .5)) { continue; }
    let L = l3(d * inverseSqrt(d2)); let nl = dot(n6, L); let tr = tra * max(-nl, 0.) * .6; if (nl <= 0. && tr <= 0.) { continue; }
    let q2 = lf(d2 / r2); let w = 1. - q2 * q2; let sn = vec3f(textureDimensions(shade)) / vec3f(1., 1., ${SLOTN}.); let sq = clamp((wp + N0 * .3 - lo) / (hi - lo) * sn, vec3f(.5), sn - .5); let sv = l2(textureSampleLevel(shade, Vs, (sq + vec3f(0., 0., lo4.w * sn.z)) / vec3f(textureDimensions(shade)), 0.).rg); let e2 = min(wp.xz - lo.xz, hi.xz - wp.xz);
    let E = l3(min(l1.rgb * (l0.w * hi4.w / (d2 + .12)), vec3f(30000.))) * w * w * mix(1., sv.r, w6) * select(sv.g, 1., min(e2.x, e2.y) > .5); let up = max(nl, 0.);
    Lo += min(E * (dif * (up + tr) + up * gloss16(n6, v6, L, a6, F0, nv6, nl, top)), l3(4000.));
  }
`)

const flash16 = c => {
  let t = rep(c, 'let L = d / sqrt(d2); let ca = dot(-L, fd.xyz);',
    'let L = d / sqrt(d2); let ca = dot(-L, fd.xyz); let L6 = l3(L);')
  return cut(t, 'let E = vec3f(1., .93, .8) * fp.w * cookie * s / (d2 + 2.6);', 'if (id == 18)',
    'let E = l3(vec3f(1., .93, .8) * (fp.w * cookie * s / (d2 + 2.6))); let nl = dot(n6, L6); let up = max(nl, 0.); Lo += min(E * (dif * (up + tra * max(-nl, 0.) * .5) + up * min(gloss16(n6, v6, L6, max(a6, .05), F0, nv6, nl, 4.), l3(1.6))), l3(4000.)); ')
    .replace('min(E * vec3f(.5, .9, .35)', 'min(vec3f(E) * vec3f(.5, .9, .35)')
}

const light16 = { ...control, 'lamps in 16 bits': c => small16(loop16(c)),
  'lamps and flashlight': c => small16(flash16(loop16(c))), 'bounced light in 16 bits': c => small16(ambient(c)),
  'all light in 16 bits': c => small16(ambient(flash16(loop16(c)))) }

// visibly less, for a setting. Grime, rust, moss and puddles stay; what lies on top of them goes
const line = (c, a) => {
  const i = c.indexOf(a)
  if (i < 0) throw new Error('no line ' + a.slice(0, 40))
  return c.slice(0, i) + c.slice(c.indexOf('\n', i) + 1)
}

// the film of dust, the grease
const films = c => line(line(c, '    if (!white) { let film ='), '  if (filth > 1.1 && bk) {')
const runs = c => rep(c, STR, '(n1.zxyw * .5 + n2.yzwx * .5)') // streaks without a pattern of their own
const bleedOut = c =>
  rep(cut(c, 'let bleed = smoothstep(-.42', '\n'), 'rm = smoothstep(mix(.08, -.02, deck), mix(.20, .42, deck), ra); ',
    'rm = smoothstep(mix(.08, -.02, deck), mix(.20, .42, deck), ra);')
const matt = c => rep(c, ' + ' + LG, '') // lamps give light but no shine
// rust and moss without a relief of their own
const oneRead = c =>
  rep(c, 'let o2 = h4(textureSampleGrad(B, As, ps, od, gx * os, gy * os));', 'let o2 = h4(.5, .5, .9, 0.);')
const plainBeam = c => rep(c, ' + .1 * (hash2(floor(su * 9.)) - .5)', '')
const all = (...f) => c => f.reduce((t, x) => x(t), c)
const simple = { ...control, 'no films, no streaks': all(films, runs),
  'and no run-off from rust': all(films, runs, bleedOut), 'lamps without shine': matt,
  'rust and moss without relief': oneRead, 'all of these': all(films, runs, bleedOut, matt, oneRead, plainBeam) }
const SETS = { simple, light16, lamps, lean, corners, parts, noise, special, dirt, small, relief }
const E = SET === 'mine' ? {} : SETS[SET] || SETS.parts

if (SET === 'mine') {
  Object.assign(E, raw)
} else {
  for (const k in E) {
    const f = E[k]
    if (f.vertex) continue
    E[k] = c => {
      let head = ''
      const out = inU(c, u => {
        let r = f(u)
        for (const d of ['enable f16;\n', 'diagnostic(off, derivative_uniformity);\n']) {
          if (r.startsWith(d)) {
            head += d
            r = r.slice(d.length)
          }
        }
        return r
      })
      return head + out
    }
  }
}
