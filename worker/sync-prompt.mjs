/* Copies into src/index.js, so the deployed single file never drifts from its sources:
     - the assistant's instructions from hub/data/assistant-prompt.js
     - a compact copy of the golden evaluation set (eval/golden.json) and the site's tool list (eval/tools.json), used by /v1/eval
   Run after editing any of them:  node worker/sync-prompt.mjs */
import fs from 'node:fs';
import vm from 'node:vm';
const here = new URL('.', import.meta.url);
const box = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL('../hub/data/assistant-prompt.js', here), 'utf8'), box);
const p = box.window.HubAssistantPrompt, file = new URL('src/index.js', here);
const golden = JSON.parse(fs.readFileSync(new URL('eval/golden.json', here), 'utf8'));
const tools = JSON.parse(fs.readFileSync(new URL('eval/tools.json', here), 'utf8'));
export const KEEP = ['id', 'cat', 'core', 'role', 'q', 'msgs', 'tools', 'all', 'none', 'tool', 'args', 'help', 'child'];
export function compact(g, t) {
  return { tools: t, items: g.items.map(x => { const o = {}; KEEP.forEach(k => { if (x[k] !== undefined) o[k] = x[k]; }); return o; }) };
}
const src = fs.readFileSync(file, 'utf8');
const prompts = '/*__PROMPTS__*/\nconst SYSTEM_PROMPT = ' + JSON.stringify(p.system) + ';\nconst CHECK_PROMPT = ' + JSON.stringify(p.check) + ';\n/*__END_PROMPTS__*/';
const evalBlock = '/*__EVAL__*/\nconst EVAL_SET = ' + JSON.stringify(compact(golden, tools)) + ';\n/*__END_EVAL__*/';
const out = src.replace(/\/\*__PROMPTS__\*\/[\s\S]*?\/\*__END_PROMPTS__\*\//, () => prompts).replace(/\/\*__EVAL__\*\/[\s\S]*?\/\*__END_EVAL__\*\//, () => evalBlock);
if (process.argv[1] && new URL('file://' + process.argv[1]).href === import.meta.url) {
  if (out === src) console.log('instructions and evaluation set already in sync'); else { fs.writeFileSync(file, out); console.log('instructions and evaluation set copied into src/index.js'); }
}
