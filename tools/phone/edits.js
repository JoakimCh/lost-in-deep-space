// Versions of the surface shader for tools/phone, in sets. Every edit works on the finished WGSL, inside uber() only; text that is no longer there is reported, never skipped in silence
const cut=(c,a,b,r='')=>{const i=c.indexOf(a); if(i<0) throw new Error('no '+a.slice(0,40)); const j=c.indexOf(b,i+1); if(j<0) throw new Error('no end '+b.slice(0,40)); return c.slice(0,i)+r+c.slice(j)}, rep=(c,a,b)=>{if(!c.includes(a)) throw new Error('no '+a.slice(0,50)); return c.split(a).join(b)};
const calls=(c,fn,f)=>{let o='',i=0; for(;;){const j=c.indexOf(fn+'(',i); if(j<0) return o+c.slice(i); let d=0,k=j+fn.length,s=k+1,A=[]; for(;;k++){const x=c[k]; if(x==='(') d++; else if(x===')'){if(--d===0){A.push(c.slice(s,k)); break}} else if(x===','&&d===1){A.push(c.slice(s,k)); s=k+1}} o+=c.slice(i,j)+f(A.map(x=>x.trim())); i=k+1}};
const FAKE='(vec4f(.5) + ap.xyzx * 1e-4)', inU=(c,f)=>{const i=Math.max(0,c.indexOf('fn uber')); return c.slice(0,i)+f(c.slice(i))};
const N=k=>`textureSampleLevel(N3, Vs, ap * ${k}, 0.)`, STR='textureSampleLevel(N3, Vs, vec3f(ap.x * .32, ap.y * .012, ap.z * .32), 0.)';
const control={'control (same shader)':c=>c+'\n// the same\n'};
const parts={ ...control,
 'flat colour':c=>rep(c,'  // cotangent frame','  if (dist > -1.) { return vec4f(col.rgb * .05, 1.); }\n  // cotangent frame'),
 'no pattern noise':c=>[N('.055'),N('.27'),N('1.37'),STR].reduce((t,x)=>rep(t,x,FAKE),c),
 'no dirt and rust':c=>cut(c,'  if (id < 5 || id == 10 || id > 21 || white) {','  // living layer'),
 'no moss':c=>rep(rep(c,'if (rm > .01 || ga > .02) {','if (rm > .01) {'),'let mossy = ga > .02;','let mossy = false;'),
 'no special materials':c=>cut(c,'  if (id == 12) { // leaf','  alb = min(alb, h3(.62))'),
 'no baked textures':c=>['A','B'].reduce((t,x)=>rep(t,`h4(textureSampleGrad(${x}, As, suv, layer, gx, gy)); ${x==='A'?'var b':''}`.trimEnd(),`h4(${FAKE}); ${x==='A'?'var b':''}`.trimEnd()),c),
 'no lamps':c=>cut(c,'  for (var i = 0; i < nd; i++) {','  // flashlight'),
 'no flashlight':c=>cut(c,'  let fp = gl(1);','  Lo += l3(emis);'),
 'no bounced light':c=>rep(['0','1','2'].reduce((t,k)=>rep(t,`let c${k} = textureSampleLevel(sh${k}, Vs, sp, 0.);`,`let c${k} = (vec4f(.05) + sp.xyzx * 1e-4);`),c),'textureSampleLevel(vox, Vs, (wp + N0 * .42) / WIN, 0.).a','.3'),
 'no reflections':c=>cut(c,'  if (ro < .35 && (q > .5','  let ab = vec4f('),
 'no fog':c=>rep(c,'let fg = textureSampleLevel(fog, Fs, vec3f(frag.xy / g7.xy, fz), 0.);','let fg = vec4f(.01, .01, .01, .9 + fz * 1e-4);'),
 'unused detail code out':c=>cut(cut(c,'  if (near) {','  var a = h4('),'  if (q > .5 && dist < 5.','  let flesh = dirt'),
};
// the pattern noise: first each read by itself, then ways to get the same with less
const noise={ ...control, 'no n1 (.055)':c=>rep(c,N('.055'),FAKE), 'no n2 (.27)':c=>rep(c,N('.27'),FAKE), 'no n3 (1.37)':c=>rep(c,N('1.37'),FAKE), 'no str':c=>rep(c,STR,FAKE) };
// the special materials still in the shader everything uses (5.1: only the big shader still reads that noise)
const end='  alb = min(alb, h3(.62))', isFull=c=>c.includes('id == 13) { // CRT');
const special={ ...control, 'leaves out':c=>isFull(c)?c:cut(c,'  if (id == 12) { // leaf',end) };
// dirt, rust and moss, piece by piece.
const over=T=>`textureSampleGrad(${T}, As, ps, od, gx * os, gy * os)`;
const dirt={ ...control, 'rust out':c=>cut(c,'    if (id < 5 || white) { // rust eats','    if (!white) { let film ='), 'rust and moss without their surfaces':c=>[over('A'),over('B')].reduce((t,x)=>rep(t,x,FAKE),c), 'neither rust nor moss laid on':c=>cut(c,'  if (rm > .01 || ga > .02) {','  if (id == 6 || id == 7) { trans'), 'white housings do not age':c=>rep(c,'let white = id == 15 && ex > 3.5 && ex < 5.5;','let white = false;') };
const small={ ...control, 'wood does not rot':c=>cut(c,'  if (id == 22) { // wood','  if (filth > 1.1'), 'no wallpaper':c=>cut(c,'  if (id == 23) { // wallpaper','  // Rust and moss each'), 'no stains on cloth':c=>cut(c,'  if (id == 9) { // cloth','  if (id == 23)'), 'plain tiles':c=>cut(c,'  if (id == 10) { // tiles','  if (id == 9)'), 'no grease':c=>cut(c,'  if (filth > 1.1 && bk)','  // living layer'), 'no film':c=>cut(c,'    if (!white) { let film = smoothstep(.45','  }\n'), 'no puddles':c=>cut(c,'  if (bk) {\n    pud =','  let nl = length'), 'all these':c=>cut(cut(cut(c,'  if (id == 10) { // tiles','  // Rust and moss each'),'  if (id == 22) { // wood','  // living layer'),'  if (bk) {\n    pud =','  let nl = length') };
// src/render/lib.js as it is on this computer, against the published one
const body=(c,size,wet,after=x=>x)=>{const isFull=c.includes('fn sky9'), i=c.indexOf('fn uber'), k=c.indexOf('\n}',i)+2, t=after(isFull?MINE.full:wet?MINE.wet:MINE.plain).trim(); return (size?'enable f16;\n':'')+c.slice(0,i).replace(/^alias [hl]f.*$/gm,'')+MINE.small[size]+'\n'+t+c.slice(k)};
const raw=MINE&&{ ...control, 'this folder, 32-bit':c=>body(c,0), 'this folder, 16-bit':c=>body(c,2) };
// bump mapping and the size of the baked textures. A smaller one is imitated by reading the smaller copy that each texture carries with it anyway
const FLAT=c=>rep(c,'var N = normalize(T * f32(nt.x) + Bt * f32(nt.y) + N0 * f32(sqrt(max(1. - dot(nt, nt), .05))));','var N = N0;'), less=n=>c=>rep(c,'let gx = ux * us; let gy = uy * us;',`let gx = ux * us * ${n}.; let gy = uy * us * ${n}.;`), bare=c=>cut(cut(c,'  if (near) {','  var a = h4('),'  if (q > .5 && dist < 5.','  let flesh = dirt');
const relief={ ...control, 'no bump mapping':FLAT, 'no bump, no detail code':c=>bare(FLAT(c)), 'textures half size':less(2), 'textures a quarter':less(4), 'textures an eighth':less(8) };
const SETS={parts,noise,special,dirt,small,relief}, E=SET==='mine'?{}:SETS[SET]||SETS.parts;
if(SET==='mine') Object.assign(E,raw); else for(const k in E){const f=E[k]; E[k]=c=>{let head=''; const out=inU(c,u=>{let r=f(u); for(const d of ['enable f16;\n','diagnostic(off, derivative_uniformity);\n']) if(r.startsWith(d)){head+=d; r=r.slice(d.length)} return r}); return head+out}}
