// Versions of the surface shader for tools/phone, in sets. Every edit works on the finished WGSL, inside uber() only; text that is no longer there is reported, never skipped in silence
const cut=(c,a,b,r='')=>{const i=c.indexOf(a); if(i<0) throw new Error('no '+a.slice(0,40)); const j=c.indexOf(b,i+1); if(j<0) throw new Error('no end '+b.slice(0,40)); return c.slice(0,i)+r+c.slice(j)}, rep=(c,a,b)=>{if(!c.includes(a)) throw new Error('no '+a.slice(0,50)); return c.split(a).join(b)};
const calls=(c,fn,f)=>{let o='',i=0; for(;;){const j=c.indexOf(fn+'(',i); if(j<0) return o+c.slice(i); let d=0,k=j+fn.length,s=k+1,A=[]; for(;;k++){const x=c[k]; if(x==='(') d++; else if(x===')'){if(--d===0){A.push(c.slice(s,k)); break}} else if(x===','&&d===1){A.push(c.slice(s,k)); s=k+1}} o+=c.slice(i,j)+f(A.map(x=>x.trim())); i=k+1}};
const FAKE='(vec4f(.5) + ap.xyzx * 1e-4)', inU=(c,f)=>{const i=Math.max(0,c.indexOf('fn uber')); return c.slice(0,i)+f(c.slice(i))};
const parts={
 'flat colour':c=>cut(c,'  let px = dpdx(wp);','  // cotangent frame','  if (dist > -1.) { return vec4f(col.rgb * .05, 1.); }\n  let px = dpdx(wp); let py = dpdy(wp); let ux = dpdx(uv); let uy = dpdy(uv);\n'),
 'no pattern noise':c=>{c=rep(c,'var f = field(N3, Vs, ap);','var f = Field(.3 + ap.x * 1e-4, .5, .3, 0.);'); for(const k of ['.055','.27','1.37','5.1']) c=rep(c,`textureSampleLevel(N3, Vs, ap * ${k}, 0.)`,FAKE); return rep(c,'textureSampleLevel(N3, Vs, vec3f(ap.x * .32, ap.y * .012, ap.z * .32), 0.)',FAKE)},
 'no dirt and rust':c=>cut(c,'  if (id < 5 || id == 10 || id > 21) {','  // living layer'),
 'no moss':c=>cut(c,'  if (bk) {\n    let low','  if (id == 6 || id == 7) { trans'),
 'no special materials':c=>cut(c,'  if (id == 12) { // leaf','  alb = min(alb, vec3f(.62))'),
 'no baked textures':c=>rep(rep(c,'var a = textureSampleGrad(A, As, suv, layer, gx, gy);','var a = '+FAKE+';'),'var b = textureSampleGrad(B, As, suv, layer, gx, gy);','var b = '+FAKE+';'),
 'no lamps':c=>cut(c,'  for (var i = 0; i < nd; i++) {','  // flashlight'),
 'no flashlight':c=>cut(c,'  let fp = gl(1);','  Lo += emis;'),
 'no bounced light':c=>{for(const k of ['0','1','2']) c=rep(c,`let c${k} = textureSampleLevel(sh${k}, Vs, sp, 0.);`,`let c${k} = (vec4f(.05) + sp.xyzx * 1e-4);`); return rep(c,'textureSampleLevel(vox, Vs, (wp + N0 * .42) / WIN, 0.).a','.3')},
 'no reflections':c=>cut(c,'  if (rough < .35 && (q > .5','  let ab = vec4f('),
 'no fog':c=>rep(c,'let fg = textureSampleLevel(fog, Fs, vec3f(frag.xy / g7.xy, fz), 0.);','let fg = vec4f(.01, .01, .01, .9 + fz * 1e-4);'),
 'unused detail code out':c=>cut(cut(c,'  if (near) {','  var a = texture'),'  if (q > .5 && dist < 5.','  var f = '),
 'tables as constants':c=>rep(rep(c,'var LMAP = array','const LMAP = array'),'var USC = array','const USC = array'),
 'plain sampling, same look':c=>'diagnostic(off, derivative_uniformity);\n'+inU(c,u=>calls(u,'textureSampleGrad',A=>`textureSample(${A.slice(0,-2).join(', ')})`)),
 'no slanted filtering':c=>inU(rep(c,'let near = dist','let lod = .5 * log2(max(dot(gx, gx), dot(gy, gy)) * 262144.); let near = dist'),u=>calls(u,'textureSampleGrad',A=>A[0]==='atlas'?`textureSampleGrad(${A.join(', ')})`:`textureSampleLevel(${A.slice(0,-2).join(', ')}, lod)`))
};
const N=k=>`textureSampleLevel(N3, Vs, ap * ${k}, 0.)`, STR='textureSampleLevel(N3, Vs, vec3f(ap.x * .32, ap.y * .012, ap.z * .32), 0.)', AB=['A','B'].map(x=>[`textureSampleGrad(${x}, As, suv, layer, gx, gy); `,`textureSample(${x}, As, suv, layer); `]);
const fine={
 'control (same shader)':c=>c+'\n// the same\n',
 'no field()':c=>rep(c,'var f = field(N3, Vs, ap);','var f = Field(.3 + ap.x * 1e-4, .5, .3, 0.);'),
 'no n1 (.055)':c=>rep(c,N('.055'),FAKE),'no n2 (.27)':c=>rep(c,N('.27'),FAKE),'no n3 (1.37)':c=>rep(c,N('1.37'),FAKE),'no n4 (5.1)':c=>rep(c,N('5.1'),FAKE),'no str':c=>rep(c,STR,FAKE),
 'n4 only within 8 m':c=>rep(c,`let n4 = ${N('5.1')};`,`var n4 = vec4f(.5); if (dist < 8.) { n4 = ${N('5.1')}; }`),
 'n3 and n4 read coarsely':c=>rep(rep(c,N('5.1'),N('.27').replace('ap * .27','ap * .29')),N('1.37'),N('.31')),
 'plain sampling, base only':c=>{const i=c.indexOf('  var a = textureSampleGrad'), j=c.indexOf('\n',i); return 'diagnostic(off, derivative_uniformity);\n'+c.slice(0,i)+c.slice(i,j).split('textureSampleGrad').join('textureSample').split(', gx, gy').join('')+c.slice(j)},
 'no water and pools':c=>cut(c,'  if (id == 21) { // standing','  if (id == 20) {'),
 'no ceramic branch':c=>cut(c,'  else if (id == 15) {','  else if (id == 16) {')
};
// 16-bit numbers for everything between the texture reads and the finished normal; places and texture coordinates stay 32-bit
const HALF=['alb','nt','rough','metal','h','emis','trans','n1','n2','n3','n4','str','spots','rag','up','side','gm','pud'], KIND={alb:'vec3f',nt:'vec2f',emis:'vec3f',n1:'vec4f',n2:'vec4f',n3:'vec4f',n4:'vec4f',str:'vec4f'};
const full32=s=>s.replace(/\bvec([234])h\(/g,'vec$1f('), halfDirt=c=>{const i=c.indexOf('  var a = textureSampleGrad'), j=c.indexOf('  var N = normalize(T'); let r=c.slice(i,j), z=c.slice(j);
 r=r.replace(/\/\*.*?\*\//g,'').replace(/\/\/.*$/gm,''); r=r.replace(/let filth = [^;]*; let clean = [^;]*;/,'let filth = abs(dirt) * 1.984; let clean = saturate(1. - filth * 1.6); let filthH = f16(filth); let cleanH = f16(clean);\n');
 r=rep(r,r.slice(r.indexOf('  var f = field'),r.indexOf('\n',r.indexOf('  var f = field'))),'  var f = field(N3, Vs, ap); f.flesh = select(0., 1., dirt < -.02); FIELDS');
 r=r.replace(/\bvec([234])f\(/g,'vec$1h(').replace(/\bcol\./g,'colH.').replace(/\bmat\./g,'matH.').replace(/\bN0\.y/g,'f16(N0.y)');
 r=r.split('\n').map(l=>l.includes('let filth =')||l.includes('let filthH')?l:l.replace(/\bfilth\b/g,'filthH').replace(/\bclean\b/g,'cleanH').replace(/f\.(growth|rust|wet)\b/g,(m,k)=>'f_'+k)).join('\n');
 r=rep(r,'FIELDS','let f_growth = f16(f.growth); let f_rust = f16(f.rust); let f_wet = f16(f.wet) * min(filthH * 1.1, 1.25);');
 for(const k of ['textureSampleGrad','textureSampleLevel']) r=calls(r,k,A=>`vec4h(${k==='textureSampleGrad'?'textureSampleGrad':'textureSampleLevel'}\u0001(${full32(A.join(', '))}))`); r=calls(r,'hash1',A=>`f16(hash1\u0001(${full32(A.join(', '))}))`); r=r.split('\u0001').join('');
 r=r.replace(/select\(0\., 1\., /g,'select(0.h, 1.h, ').replace('select(0., .035, pl)','select(0.h, .035h, pl)').replace('select(.8, .25, pl)','select(.8h, .25h, pl)').replace('select(.05, .62, id == 24)','select(.05h, .62h, id == 24)').replace('var gm = 0.;','var gm = 0.h;').replace('var pud = 0.;','var pud = 0.h;').replace('var trans = 0.;','var trans = 0.h;').replace('f.flesh = select(0.h, 1.h,','f.flesh = select(0., 1.,');
 r=rep(r,'(1. - dist / 5.)','f16(1. - dist / 5.)');
 r=rep(r,'let far = smoothstep(.35, .9, max(length(gx), length(gy)) * 8.);','let far = f16(smoothstep(.35, .9, max(length(gx), length(gy)) * 8.));'); r=rep(r,'let q = abs(fract(suv * 8.) - .5) * 2.;','let q = vec2h(abs(fract(suv * 8.) - .5) * 2.);');
 { const a=r.indexOf('    let c = floor(suv * 8.); let k = i32(ex'), b=r.indexOf('\n  }',a); r=r.slice(0,a)+full32(r.slice(a,b)).replace(/0\.h/g,'0.').replace(/1\.h/g,'1.').replace('alb *= mix(vec3f(1.), vec3f(.3, .31, .33), ','alb *= mix(vec3h(1.), vec3h(.3, .31, .33), f16(').replace(/;\s*$/,');')+r.slice(b) }
 r=rep(r,'let sq = abs(fract(ap.xz * .5 + .5) - .5) * 2.;','let sq = vec2h(abs(fract(ap.xz * .5 + .5) - .5) * 2.);'); r=rep(r,'smoothstep(lw * 1.6, lw * .4, weld) * (.007 / lw) * smoothstep(16., 8., dist)','f16(smoothstep(lw * 1.6, lw * .4, f32(weld)) * (.007 / lw) * smoothstep(16., 8., dist))');
 r=rep(r,'let low = smoothstep(1.2, 0., fract(ap.y / 4.5) * 4.5) * .22;','let low = f16(smoothstep(1.2, 0., fract(ap.y / 4.5) * 4.5) * .22);'); r=rep(r,'sin(vec2h(3.1, 7.3) * pi)','sin(vec2f(3.1, 7.3) * f32(pi))'); r=rep(r,'sin(vec2h(3.1, 7.3) * (pi + select(1., -1., pf > .5)))','sin(vec2f(3.1, 7.3) * (f32(pi) + select(1., -1., pf > .5)))');
 for(const k of HALF) z=z.replace(new RegExp('(?<![.\\w])'+k+'\\b','g'),k+'_f'); const back=HALF.map(k=>`var ${k}_f = ${KIND[k]||'f32'}(${k});`).join(' ');
 return 'enable f16;\n'+c.slice(0,i)+'  let colH = vec4h(col); let matH = vec4h(mat);\n'+r+'  '+back+'\n'+z };
const half={ 'control (same shader)':fine['control (same shader)'], '16-bit dirt, rust, moss':halfDirt };
const plainBase=c=>{for(const x of ['A','B']) c=rep(c,`textureSampleGrad(${x}, As, suv, layer, gx, gy)`,`textureSample(${x}, As, suv, layer)`); return 'diagnostic(off, derivative_uniformity);\n'+c}, heads=f=>c=>{const r=f(c), on=r.includes('enable f16;'), d=r.includes('diagnostic(off'); return (on?'enable f16;\n':'')+(d?'diagnostic(off, derivative_uniformity);\n':'')+r.replace('enable f16;\n','').replace('diagnostic(off, derivative_uniformity);\n','')};
const dry=fine['no water and pools'];
const both={ 'control (same shader)':half['control (same shader)'], '16-bit':halfDirt, 'plain base':heads(plainBase), '16-bit + plain base':heads(c=>plainBase(halfDirt(c))), '16-bit + plain everywhere':heads(c=>'diagnostic(off, derivative_uniformity);\n'+calls(halfDirt(c),'textureSampleGrad',A=>`textureSample(${A.slice(0,-2).join(', ')})`)), '16-bit + plain base + no water':heads(c=>plainBase(halfDirt(dry(c)))) };
// src/render/lib.js as it is on this computer, against the published one
const body=(c,size,wet,after=x=>x)=>{const isFull=c.includes('fn sky9'), i=c.indexOf('fn uber'), k=c.indexOf('\n}',i)+2, t=after(isFull?MINE.full:wet?MINE.wet:MINE.plain).trim(); return (size?'enable f16;\n':'')+c.slice(0,i).replace(/^alias [hl]f.*$/gm,'')+MINE.small[size]+'\n'+t+c.slice(k)};
const loose=(t,all)=>all?calls(t,'textureSampleGrad',A=>`textureSample(${A.slice(0,-2).join(', ')})`):['A','B'].reduce((s,x)=>rep(s,`textureSampleGrad(${x}, As, suv, layer, gx, gy)`,`textureSample(${x}, As, suv, layer)`),t), D='diagnostic(off, derivative_uniformity);\n', diag=s=>s.startsWith('enable f16;\n')?'enable f16;\n'+D+s.slice(12):D+s;
const raw=MINE&&{ 'control (same shader)':c=>c+'\n// the same\n', '32-bit':c=>body(c,0,true), '16-bit dirt':c=>body(c,1,true), '16-bit dirt and light':c=>body(c,2,true), '16-bit dirt, water out':c=>body(c,1), '16-bit both, water out':c=>body(c,2), 'both, water out, plain base':c=>diag(body(c,2,false,t=>loose(t))), 'both, water out, plain everywhere':c=>diag(body(c,2,false,t=>loose(t,1))) };
const SETS={parts,fine,half,both}, E=SET==='mine'?{}:SETS[SET]||SETS.parts;
if(SET==='mine') Object.assign(E,raw); else for(const k in E){const f=E[k]; E[k]=c=>{let head=''; const out=inU(c,u=>{let r=f(u); for(const d of ['enable f16;\n','diagnostic(off, derivative_uniformity);\n']) if(r.startsWith(d)){head+=d; r=r.slice(d.length)} return r}); return head+out}}
