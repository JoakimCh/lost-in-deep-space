// How everything that lives, flies or lies about in numbers moves: one function per kind, fn name(p, r, ip, a, isN) -> vec3f. They all share one material, which looks up its kind by number: with a
// material of its own each kind brought another copy of the big surface shader, and twenty of those took a phone twenty seconds to make. Say pose(`fn ...`) where the module is loaded, never later
import { wgsl, wgslFn } from 'three/tsl'
const ALL = []
export const pose = src => { if (!ALL.includes(src)) ALL.push(src); return src }
export const poseNo = src => { const i = ALL.indexOf(src); if (i < 0) throw new Error('a pose nobody announced: ' + src.slice(0, 40)); return i }
export const poseAny = () => wgslFn(`fn poseAny(kind: f32, p: vec3f, r: vec4f, ip: vec4f, a: vec4f, isN: f32) -> vec3f { switch (i32(kind + .5)) { ${ALL.map((_, i) => `case ${i}: { return pose_${i}(p, r, ip, a, isN); }`).join(' ')} default: { return p; } } }`, ALL.map((s, i) => wgsl(s.trim().replace(/^fn\s+\w+/, `fn pose_${i}`))))
