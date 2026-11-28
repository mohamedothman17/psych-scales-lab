// Resumable checkpoints: one small JSON file per harvesting job (source + endpoint + query).
// Adapters save their cursor/resumption token after every page. A finished job keeps
// `lastCompleted` so the next run can harvest incrementally from that date.

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export function jobKey(parts) {
  const label = parts.filter(Boolean).join('_').replace(/[^A-Za-z0-9._-]+/g, '-').slice(0, 60);
  const h = createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 10);
  return `${label}-${h}`;
}

export class Checkpoint {
  constructor(dir, key, { dryRun = false, fresh = false } = {}) {
    this.file = path.join(dir, 'state', key + '.json');
    this.dryRun = dryRun;
    this.data = {};
    if (!fresh) {
      try { this.data = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch { this.data = {}; }
    }
  }
  get(k, d) { return this.data[k] ?? d; }
  set(patch) {
    Object.assign(this.data, patch, { updatedAt: new Date().toISOString() });
    if (this.dryRun) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file + '.tmp', JSON.stringify(this.data, null, 2));
    fs.renameSync(this.file + '.tmp', this.file);
  }
  // In-progress state from an interrupted run, or null.
  resumeState() { return this.data.inProgress || null; }
  progress(state) { this.set({ inProgress: state }); }
  complete(startedAt, extra = {}) { this.set({ inProgress: null, lastCompleted: startedAt, ...extra }); }
}
