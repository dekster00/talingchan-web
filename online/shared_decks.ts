// Public deck sharing (user 2026-12-15: no shop; every card is free; players share decks with the community).
// A shared deck = { id, acct (account id, never sent), by (player name), byKey, avatar, name, color, deck, at, updated }.
// Kept as one JSON object: Supabase Storage bucket "community" / shared-decks.json when the database is on (no new SQL
// table needed), else online/data/shared-decks.json. Loaded once at start; writes are batched (2 s) and run in order.
// Limits: 30 decks per player (re-sharing a deck with the same name updates it), 3000 in all (oldest dropped).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SB_KEY = process.env.SUPABASE_SERVICE_KEY || '';
const CLOUD = !!(SB_URL && SB_KEY) && process.env.SHARED_DECKS_LOCAL !== '1';
const BUCKET = 'community', FILE = 'shared-decks.json';
export const PER_PLAYER = 30, MAX_ALL = 3000;

export type Shared = { id: string; slug?: string; code?: string; acct: string; by: string; byKey: string; avatar: string; name: string; color: string; deck: any; cards: number; at: string; updated: string };
let LIST: Shared[] = [];
let localPath = '';
let loaded = false;

const hdr = (extra: Record<string, string> = {}) => { const h: Record<string, string> = { apikey: SB_KEY, ...extra }; if (SB_KEY.startsWith('eyJ')) h.authorization = `Bearer ${SB_KEY}`; return h; };

export async function loadShared(dataDir: string) {
  localPath = path.join(dataDir, 'shared-decks.json');
  try {
    if (CLOUD) {
      await fetch(`${SB_URL}/storage/v1/bucket`, { method: 'POST', headers: hdr({ 'content-type': 'application/json' }), body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false }) }).catch(() => null);
      const r = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${FILE}`, { headers: hdr() });
      if (r.ok) LIST = ((await r.json()) as any).decks || [];
      else if (r.status !== 400 && r.status !== 404) throw new Error('shared decks load: ' + r.status);
    } else LIST = JSON.parse(fs.readFileSync(localPath, 'utf8')).decks || [];
  } catch (e: any) { if (e?.code !== 'ENOENT') console.error(String(e?.message || e)); }
  loaded = true;
  return LIST.length;
}

let timer: NodeJS.Timeout | null = null, writing = Promise.resolve();
function persist() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    const body = JSON.stringify({ v: 1, at: new Date().toISOString(), decks: LIST });
    writing = writing.then(async () => {
      try {
        if (CLOUD) {
          const r = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${FILE}`, { method: 'POST', headers: hdr({ 'content-type': 'application/json', 'x-upsert': 'true' }), body });
          if (!r.ok) console.error('shared decks save: ' + r.status + ' ' + (await r.text()).slice(0, 200));
        } else fs.writeFileSync(localPath, body);
      } catch (e) { console.error(e); }
    });
  }, 2000);
}
export const flushShared = async () => { if (timer) { clearTimeout(timer); timer = null; persist(); } await new Promise((ok) => setTimeout(ok, 2100)); await writing; };

const count = (deck: any) => (deck.main || []).reduce((n: number, c: any) => n + (Number(c.qty) || 0), 0);
// the list row: everything but the card list (the view call sends that)
// player/code/updated(ms) = the names the Edit mode client reads; by/updatedAt the same data
const row = (s: Shared) => ({ id: s.id, name: s.name, by: s.by, player: s.by, byKey: s.byKey, avatar: s.avatar, color: s.color, cards: s.cards, code: s.code || '', at: s.at, updatedAt: s.updated, updated: Date.parse(s.updated) || 0, cover: s.deck?.main?.[0]?.print || '' });

export function share(o: { acct: string; by: string; byKey: string; avatar: string; deck: any; name: string; color: string; slug?: string; code?: string }) {
  if (!loaded) return { error: 'Please try again in a moment.' };
  const now = new Date().toISOString(), name = o.name || o.deck.name || 'Deck';
  // the same deck again (same slug, else same name) updates the row
  const old = LIST.find((s) => s.acct === o.acct && (o.slug ? s.slug === o.slug : s.name === name));
  if (old) { Object.assign(old, { name, code: o.code || old.code, by: o.by, byKey: o.byKey, avatar: o.avatar, deck: o.deck, color: o.color, cards: count(o.deck), updated: now }); persist(); return { ok: true, id: old.id, updated: true }; }
  if (LIST.filter((s) => s.acct === o.acct).length >= PER_PLAYER) return { error: `You can share up to ${PER_PLAYER} decks. Remove one first. · แชร์ได้สูงสุด ${PER_PLAYER} เด็ค` };
  const s: Shared = { id: crypto.randomBytes(5).toString('hex'), slug: o.slug, code: o.code, acct: o.acct, by: o.by, byKey: o.byKey, avatar: o.avatar, name, color: o.color, deck: o.deck, cards: count(o.deck), at: now, updated: now };
  LIST.unshift(s);
  if (LIST.length > MAX_ALL) LIST.length = MAX_ALL;
  persist();
  return { ok: true, id: s.id, updated: false };
}
export function unshare(acct: string, id: string, name: string, admin = false, slug = '') {
  const i = LIST.findIndex((s) => (slug ? s.slug === slug : id ? s.id === id : s.name === name) && (admin || s.acct === acct));
  if (i < 0) return { error: 'No such shared deck. · ไม่พบเด็คนี้' };
  LIST.splice(i, 1); persist();
  return { ok: true };
}
// a player's name changed: their shared decks follow
export function renamed(acct: string, by: string, avatar: string) { let n = 0; for (const s of LIST) if (s.acct === acct) { s.by = by; s.avatar = avatar; n++; } if (n) persist(); }
export function mine(acct: string) { return LIST.filter((s) => s.acct === acct).map(row); }
// list: newest first (sort=new, by update time) or oldest; filter by colour, text in deck or player name, or player key
export function list(q: { sort?: string; color?: string; q?: string; by?: string; offset?: number; limit?: number; page?: number }) {
  let xs = LIST.slice();
  if (q.color) xs = xs.filter((s) => s.color.toLowerCase() === q.color!.toLowerCase());
  if (q.by) xs = xs.filter((s) => s.byKey === q.by);
  if (q.q) { const t = q.q.toLowerCase(); xs = xs.filter((s) => s.name.toLowerCase().includes(t) || s.by.toLowerCase().includes(t)); }
  xs.sort((a, b) => q.sort === 'old' ? a.updated.localeCompare(b.updated) : b.updated.localeCompare(a.updated));
  // page (0 = first, 20 a page) or offset + limit
  const lim = q.page !== undefined ? 20 : Math.max(1, Math.min(100, Math.floor(q.limit || 50))), off = q.page !== undefined ? Math.max(0, Math.floor(q.page)) * lim : Math.max(0, Math.floor(q.offset || 0));
  return { ok: true, total: xs.length, offset: off, more: off + lim < xs.length, decks: xs.slice(off, off + lim).map(row) };
}
export function view(id: string) { const s = LIST.find((x) => x.id === id); return s ? { ...row(s), deck: s.deck } : null; }
