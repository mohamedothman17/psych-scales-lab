/* Runs a few golden items through the public chat route, the way the site does, and grades them with the same
   grader as /v1/eval. It needs no secret, so it uses the anonymous daily quota (15 a day per address by default):
   keep it to a few items. Tool calls the item does not expect get a "not available" result and a second round.
     node worker/eval/run-public.mjs --limit 3
     node worker/eval/run-public.mjs --ids sc-mw-ar,cr-self-ar --base https://api.osom.site
     node worker/eval/run-public.mjs --set core --offset 0 --limit 5 --json
   Options: --base URL (default https://api.osom.site), --origin (default https://osom.site), --set all|core, --cat NAME,
   --ids a,b, --offset N, --limit N (max 10), --gap SECONDS between requests (default 11, the per-minute limit), --json.
   Behind an HTTPS proxy, Node's fetch needs: NODE_USE_ENV_PROXY=1 node worker/eval/run-public.mjs ... */
import fs from 'node:fs';
import { internals as W } from '../src/index.js';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : d; };
const flag = k => process.argv.includes('--' + k);
const BASE = arg('base', 'https://api.osom.site').replace(/\/+$/, ''), ORIGIN = arg('origin', 'https://osom.site');
const golden = JSON.parse(fs.readFileSync(new URL('golden.json', import.meta.url), 'utf8'));
const tools = JSON.parse(fs.readFileSync(new URL('tools.json', import.meta.url), 'utf8'));
let items = golden.items.filter(x => arg('set', 'all') === 'all' || x.core);
if (arg('cat')) items = items.filter(x => x.cat === arg('cat'));
if (arg('ids')) { const ids = arg('ids').split(','); items = items.filter(x => ids.indexOf(x.id) > -1); }
const offset = Math.max(0, parseInt(arg('offset', '0'), 10) || 0), limit = Math.min(10, Math.max(1, parseInt(arg('limit', '3'), 10) || 3));
const chunk = items.slice(offset, offset + limit), gap = Math.max(0, parseFloat(arg('gap', '11'))) * 1000;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function ask(body) {
  const t0 = Date.now(), ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 120000);
  const out = { text: '', calls: [], provider: '', model: '', code: '', ms: 0, firstMs: 0 };
  try {
    const res = await fetch(BASE + '/v1/chat', { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json', accept: 'text/event-stream' }, body: JSON.stringify(body), signal: ctl.signal });
    if (!res.ok) { let j = {}; try { j = await res.json(); } catch (e) { /* not json */ } out.code = (j.error && j.error.code) || 'http_' + res.status; return out; }
    const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      buf += dec.decode(value || new Uint8Array(), { stream: !done });
      const s = W.sseSplit(done ? buf + '\n\n' : buf); buf = s.rest;
      for (const ev of s.events) {
        if (ev.type === 'delta') { if (!out.firstMs) out.firstMs = Date.now() - t0; out.text += ev.text; }
        else if (ev.type === 'reset') { out.text = ''; out.calls = []; }
        else if (ev.type === 'tool_call') out.calls.push(ev);
        else if (ev.type === 'done') { out.provider = ev.provider; out.model = ev.model || ''; }
        else if (ev.type === 'error') out.code = ev.code;
      }
      if (done) break;
    }
  } catch (e) { out.code = e.name === 'AbortError' ? 'client_timeout' : 'network'; }
  finally { clearTimeout(timer); out.ms = Date.now() - t0; }
  return out;
}

const rows = [];
for (const [i, it] of chunk.entries()) {
  if (i) await sleep(gap);
  const base = { v: 1, role: it.role || 'researcher', messages: it.msgs || [{ role: 'user', content: it.q }], tools: it.tools ? tools : [] };
  let out = await ask(base);
  if (!out.code && out.calls.length && !it.tool) {
    await sleep(gap);
    const calls = out.calls.map((k, j) => ({ id: k.id || 'e' + j, name: k.name, args: k.args || {}, meta: k.meta }));
    const msgs = base.messages.concat([{ role: 'assistant', content: out.text, tool_calls: calls }], calls.map(k => ({ role: 'tool', tool_call_id: k.id, name: k.name, content: JSON.stringify({ ok: false, error: 'not_available_in_eval' }) })));
    const first = out; out = await ask(Object.assign({}, base, { messages: msgs })); out.ms += first.ms;
  }
  const g = W.grade(it, out);
  rows.push({ id: it.id, cat: it.cat, pass: g.pass, why: g.why, by: out.provider, model: out.model, ms: out.ms, first_text_ms: out.firstMs, answer: out.text.slice(0, 400), calls: out.calls.map(k => k.name) });
  if (!flag('json')) console.log((g.pass ? 'PASS ' : 'FAIL ') + it.id + '  [' + (out.provider || out.code) + (out.model ? ' ' + out.model : '') + ', ' + out.ms + ' ms]' + (g.pass ? '' : '  ' + g.why.join(' ') + '\n     ' + out.text.replace(/\s+/g, ' ').slice(0, 220)));
}
const passed = rows.filter(r => r.pass).length;
if (flag('json')) console.log(JSON.stringify({ base: BASE, offset, limit, total: items.length, passed, scored: rows.length, rows }, null, 1));
else console.log(`\n${passed} of ${rows.length} passed (items ${offset}..${offset + rows.length - 1} of ${items.length})`);
