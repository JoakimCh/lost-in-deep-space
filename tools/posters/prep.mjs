// Gets a poster picture ready for the game: cuts a little off the sides, makes it 2:3 and 512 x 768, and saves it as
// posters/name.webp.
//   node tools/posters/prep.mjs picture.png cat [--trim .008]     trim: share of the width cut off all round; .03 for a
//     picture with torn edges painted in
// The game itself wears it down (src/ship/sheets.js). Then add the name to PICTURED in src/ship/posters.js. Needs
// Python with Pillow.
import { execFileSync } from 'node:child_process'

const a = process.argv.slice(2)
const i = a.indexOf('--trim')
const trim = i < 0 ? .008 : +a.splice(i, 2)[1]
const [file, name] = a
const out = new URL(`../../posters/${name}.webp`, import.meta.url).pathname

console.log(execFileSync('python3', ['-c', `import sys, os
from PIL import Image
f, o, t = sys.argv[1], sys.argv[2], float(sys.argv[3]); i = Image.open(f).convert('RGB'); c = int(i.width * t); i = i.crop((c, c, i.width - c, i.height - c)); w, h = i.size
if w * 3 > h * 2: d = (w - h * 2 // 3) // 2; i = i.crop((d, 0, w - d, h))
else: d = (h - w * 3 // 2) // 2; i = i.crop((0, d, w, h - d))
i.resize((512, 768), Image.LANCZOS).save(o, quality=80, method=6); print(o, os.path.getsize(o) // 1024, 'kB')`, file,
  out, String(trim)]).toString().trim())
