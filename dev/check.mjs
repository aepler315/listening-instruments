// Syntax-check the inline <script> blocks of HTML files (and plain .js/.mjs files).
//   node dev/check.mjs fault-landscape/index.html [more files...]
import fs from 'node:fs';
import vm from 'node:vm';
let failed = 0;
for (const file of process.argv.slice(2)) {
  const src = fs.readFileSync(file, 'utf8');
  const blocks = /\.html?$/i.test(file) ? [...src.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]) : [src];
  blocks.forEach((code, i) => {
    try { new vm.Script(code, { filename: `${file}#script${i}` }); }
    catch (e) { failed++; console.error(`${file} script ${i}: ${e.message}`); }
  });
  if (!failed) console.log(`ok  ${file} (${blocks.length} script block${blocks.length === 1 ? '' : 's'})`);
}
process.exit(failed ? 1 : 0);
