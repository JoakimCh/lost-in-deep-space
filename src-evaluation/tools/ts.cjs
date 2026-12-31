const ts=require('/usr/share/code/resources/app/extensions/node_modules/typescript/lib/typescript.js')
const fs=require('fs'),path=require('path')
const root=path.resolve(process.argv[2]);const files=[];(function w(d){for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=d+'/'+f.name;f.isDirectory()?w(p):p.endsWith('.js')&&files.push(p)}})(root)
const lib=path.dirname(require.resolve('/usr/share/code/resources/app/extensions/node_modules/typescript/lib/typescript.js'))
const o={allowJs:true,checkJs:true,noEmit:true,strict:false,target:99,module:99,moduleResolution:100,skipLibCheck:true,lib:fs.existsSync(lib+'/lib.esnext.d.ts')?['lib.esnext.d.ts','lib.dom.d.ts','lib.dom.iterable.d.ts']:undefined}
const p=ts.createProgram(files,o);const out=[]
for(const f of files){const sf=p.getSourceFile(f);for(const d of [...p.getSyntacticDiagnostics(sf),...p.getSemanticDiagnostics(sf)]){const{line}=sf.getLineAndCharacterOfPosition(d.start);out.push([path.relative(root,f),line+1,d.code,sf.text.slice(d.start,d.start+d.length).split('\n')[0].slice(0,60),ts.flattenDiagnosticMessageText(d.messageText,' ').slice(0,230)].join('\t'))}}
fs.writeFileSync(process.argv[3],out.join('\n'));console.log(files.length,out.length)
