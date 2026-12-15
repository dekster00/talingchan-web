// Game economy for player accounts (2026-11-02, user: "feel excited every time they log in ... daily login rewards,
// earn resources, open card packs, collect cards, build decks"; design: talingchan/consultant/game-experience-design.md).
// Everything here is decided on the server and saved in the account's `prog` (accounts.ts); the game only asks and shows.
//   wallet: coins, pack tickets, dust (card dust from duplicates)       levels: rewards for each new level
//   7-day login calendar (a missed day doesn't reset)                  3 daily missions (1 re-roll a day) + first win x2
//   bot games: small EXP/coins with a daily cap, via a start/finish ticket (the server can't watch an offline bot game)
//   owned cards + packs per set (5 cards, odds shown, SCR pity at 40) + crafting + starter decks
//   ranked: tiers Bronze..Master from rank points, monthly seasons, hidden MMR (Elo) for matchmaking
// Hybrid rule (user, 2026-11-02): Ranked and anything that pays coins needs a deck of owned cards; bot games, friend
// rooms and practice take any cards (EXP still counts, coins don't).
// No real money anywhere.
import crypto from 'node:crypto';
import { levelOf } from './accounts.ts';

// ---------------------------------------------------------------- days (Thailand time, UTC+7)
export const today = (now = Date.now()) => new Date(now + 7 * 3600e3).toISOString().slice(0, 10);
export const seasonOf = (now = Date.now()) => today(now).slice(0, 7); // "2026-11"

// ---------------------------------------------------------------- numbers (all in one place)
export const PRICE = { pack: 100 }; // coins per pack (or 1 ticket)
export const LOGIN_DAYS = [
  { coins: 100 }, { coins: 150 }, { tickets: 1 }, { coins: 200 }, { dust: 50 }, { coins: 250 }, { tickets: 2, icon: 'login7', packs: { PRMO: 1 } },
];
// user 2026-11-26: easier money: a player win pays 700 coins, a bot win 500 (owned deck), duel coins capped 3000/day (bot + player together)
export const PVP = { win: { xp: 100, coins: 700 }, loss: { xp: 40, coins: 20 }, draw: { xp: 50, coins: 30 } };
export const BOT = {
  win: { hard: { xp: 60, coins: 500 }, normal: { xp: 40, coins: 500 }, easy: { xp: 20, coins: 500 } } as Record<string, { xp: number; coins: number }>,
  loss: { xp: 10, coins: 5 },
  capXp: 1200, capCoins: 3000, duelCoinsDay: 3000, maxGames: 40, // duelCoinsDay: user 2026-11-26, at most 3,000 coins a day from duels (bot + player)
  minSecs: Number(process.env.BOT_MIN_SECS ?? 60), // BOT_MIN_SECS: tests only
};
export const LEVEL_REWARD = (lv: number): Gain => ({ coins: 100, tickets: 1 + (lv % 5 === 0 ? 2 : 0), packs: { PRMO: 1 } });
// prices (user 2026-11-03): packs 100 coins, KD and BT11-BT12 200; the PROMO pack is not sold, it is a reward
// (every level up, day 7 of the login calendar, tournaments). Starter decks 600, SD09 1000.
// KD = a whole deck, 1,500 coins (user 2026-11-06)
export const packPrice = (set: string) => set.startsWith('KD') ? 1500 : (/^(CC|ODY|B2S)/.test(set) || set === 'BT11' || set === 'BT12' ? 200 : PRICE.pack); // CC01/CC02/ODY1 added 2026-11-06
// packs announced without card data yet: listed as SOON, not sold
export const SOON_PACKS: string[] = []; // CC03 card data added 2026-11-23
export const SHOP_CLOSED = new Set(['PRMO']);
export const starterPrice = (set: string) => (set === 'SD09' ? 1000 : 600);
// duplicates beyond the copy limit become dust; crafting a card costs dust by its lowest rarity
const DUST_GET: Record<string, number> = { C: 5, R: 15, SR: 40, UR: 80, SCR: 150 };
const DUST_COST: Record<string, number> = { C: 20, R: 60, SR: 200, UR: 400, SCR: 600 };
const RARITY_RANK: Record<string, number> = { C: 0, R: 1, SR: 2, UR: 3, SCR: 4 };

export const MISSIONS: Record<string, { text: string; n: number; coins: number }> = {
  win2: { text: 'Win 2 games · ชนะ 2 เกม', n: 2, coins: 100 },
  play3: { text: 'Play 3 games · เล่น 3 เกม', n: 3, coins: 80 },
  winpvp: { text: 'Win an online duel · ชนะดวลออนไลน์ 1 ครั้ง', n: 1, coins: 120 },
  ranked1: { text: 'Play a Ranked match · เล่นแรงก์ 1 เกม', n: 1, coins: 100 },
  hardbot: { text: 'Beat a Hard bot · ชนะบอทระดับยาก', n: 1, coins: 80 },
  red2: { text: 'Play 2 games with a red deck · เล่นเด็คแดง 2 เกม', n: 2, coins: 90 },
  blue2: { text: 'Play 2 games with a blue deck · เล่นเด็คฟ้า 2 เกม', n: 2, coins: 90 },
  green2: { text: 'Play 2 games with a green deck · เล่นเด็คเขียว 2 เกม', n: 2, coins: 90 },
  purple2: { text: 'Play 2 games with a purple deck · เล่นเด็คม่วง 2 เกม', n: 2, coins: 90 },
};
const COLOR_MISSION: Record<string, string> = { 'แดง': 'red2', 'ฟ้า': 'blue2', 'เขียว': 'green2', 'ม่วง': 'purple2' };

// ranked: 100 points a step, 3 steps a tier (Bronze III/II/I .. Diamond), Master from 1500
export const TIERS = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Master'];
export const RANK = { win: 20, loss: 15 };
export function tierOf(pts: number) {
  const t = Math.min(5, Math.floor(Math.max(0, pts) / 300));
  if (t === 5) return { tier: 'Master', step: 0, index: 5, name: 'Master', floor: 1500 };
  const step = 3 - Math.floor((pts - t * 300) / 100); // III, II, I
  return { tier: TIERS[t], step, index: t, name: `${TIERS[t]} ${['', 'I', 'II', 'III'][step]}`, floor: t * 300 };
}

// ---------------------------------------------------------------- the card list
export type CardRow = { code: string; name: string; type: string; rarity: string; series: string; limit: number };
export type Catalog = { byCode: Map<string, CardRow>; sets: Map<string, CardRow[]>; nameOf: Map<string, string>; lowest: Map<string, string> };
const normRarity = (r: string) => (r in RARITY_RANK ? r : r === '' ? 'C' : r === 'PR' || r === 'CBR' || r === 'USEC' ? 'SR' : 'C');
export function catalog(raw: any[]): Catalog {
  const byCode = new Map<string, CardRow>(), sets = new Map<string, CardRow[]>(), nameOf = new Map<string, string>(), lowest = new Map<string, string>();
  for (const c of raw) {
    const r = normRarity(String(c.rarity || ''));
    const row: CardRow = { code: String(c.code), name: String(c.name), type: String(c.type), rarity: r, series: String(c.series || ''), limit: Number(c.customLimit) || 4 };
    if (!byCode.has(row.code)) byCode.set(row.code, row);
    nameOf.set(row.code, row.name);
    const lo = lowest.get(row.code);
    if (!lo || RARITY_RANK[r] < RARITY_RANK[lo]) lowest.set(row.code, r);
    // packs: the BT sets, every printed rarity is a separate pull (the same code in SR and SCR = two slots)
    // B2S01 (2026-11-07, Back to School pack) = the B2SA + B2SB cards in one pack
    const pset = /^B2S[AB]$/.test(row.series) ? 'B2S01' : row.series;
    if (/^(BT\d\d|KD0[1-4]|PRMO|CC0\d|ODY1|B2S01)$/.test(pset) && row.type !== 'Life' && row.type !== 'Token') {
      if (!sets.has(pset)) sets.set(pset, []);
      sets.get(pset)!.push(row);
    }
  }
  return { byCode, sets, nameOf, lowest };
}

// ---------------------------------------------------------------- the account's progress
export type Prog = {
  coins: number; tickets: number; dust: number;
  login: { last: string; day: number }; // last claim date, next calendar index (0..6)
  daily: { date: string; missions: { id: string; got: number; claimed: boolean }[]; rerolled: boolean; firstWin: boolean; freePack: boolean };
  bot: { date: string; xp: number; coins: number; games: number };
  cards: Record<string, number>; pity: Record<string, number>; packs: number; starters: string[];
  rank: { season: string; best: number; games: number; wins: number; last?: { season: string; best: number; reward: any } };
  icons: string[]; levelPaid: number; gift?: boolean;
};
export function prog(a: { prog: any }): Prog {
  const p = (a.prog && typeof a.prog === 'object' ? a.prog : (a.prog = {})) as any;
  p.coins ??= 0; p.tickets ??= 0; p.dust ??= 0;
  p.login ??= { last: '', day: 0 };
  p.daily ??= { date: '', missions: [], rerolled: false, firstWin: false, freePack: false };
  p.bot ??= { date: '', xp: 0, coins: 0, games: 0 };
  p.cards ??= {}; p.pity ??= {}; p.packs ??= 0; p.starters ??= [];
  p.rank ??= { season: '', best: 0, games: 0, wins: 0 };
  p.icons ??= []; p.levelPaid ??= 0;
  // 2026-11-06: official BT12 swapped the numbers of BT12-046 and BT12-047; owned copies follow their card
  if (!(p as any).bt12swap) { (p as any).bt12swap = 1; const a46 = p.cards['BT12-046'], a47 = p.cards['BT12-047']; delete p.cards['BT12-046']; delete p.cards['BT12-047']; if (a47) p.cards['BT12-046'] = a47; if (a46) p.cards['BT12-047'] = a46; }
  return p as Prog;
}
const rnd = (n: number) => crypto.randomInt(n);
function newMissions(): Prog['daily']['missions'] {
  const ids = Object.keys(MISSIONS), out: string[] = [];
  while (out.length < 3) { const id = ids[rnd(ids.length)]; if (!out.includes(id)) out.push(id); }
  return out.map((id) => ({ id, got: 0, claimed: false }));
}
// a new Thai day: fresh missions, first-win bonus and free pack again, bot caps reset
export function rollDay(p: Prog, now = Date.now()) {
  const d = today(now);
  if (p.daily.date !== d) p.daily = { date: d, missions: newMissions(), rerolled: false, firstWin: false, freePack: false };
  if (p.bot.date !== d) p.bot = { date: d, xp: 0, coins: 0, games: 0 };
}

type Gain = { coins?: number; tickets?: number; dust?: number; icon?: string; packs?: Record<string, number>; xp?: number };
// user 2026-12-15 "Remove coins": in free mode every coin/ticket/dust/pack reward becomes EXP (coins / 2, ticket 20,
// dust / 2, pack 40); icons stay (cosmetic). Level-up rewards give nothing extra: titles, banners and frames unlock by level.
export function freeGain(g: Gain): Gain {
  if (!FREE_ALL) return g;
  const packs = Object.values(g.packs || {}).reduce((n, x) => n + x, 0);
  const xp = Math.round((g.coins || 0) / 2 + (g.tickets || 0) * 20 + (g.dust || 0) / 2 + packs * 40 + (g.xp || 0));
  return { ...(xp ? { xp } : {}), ...(g.icon ? { icon: g.icon } : {}) };
}
// EXP from rewards waits in prog.bonusXp until the account is at hand (flushBonus; the server calls it on each request)
export function flushBonus(a: { xp: number; prog: any }) {
  const p = prog(a), x = Math.floor((p as any).bonusXp || 0);
  if (x <= 0) return [];
  (p as any).bonusXp = 0;
  return addXp(a, x);
}
function give(p: Prog, g: Gain) {
  if (FREE_ALL) { g = freeGain(g); (p as any).bonusXp = ((p as any).bonusXp || 0) + (g.xp || 0); if (g.icon && !p.icons.includes(g.icon)) p.icons.push(g.icon); return; }
  p.coins += g.coins || 0; p.tickets += g.tickets || 0; p.dust += g.dust || 0;
  if (g.icon && !p.icons.includes(g.icon)) p.icons.push(g.icon);
  if (g.packs) { const inv = ((p as any).inv ??= {}); for (const [k, n] of Object.entries(g.packs)) inv[k] = (inv[k] || 0) + n; }
}
// XP in: level-up rewards for every level passed (paid once each, levelPaid remembers)
export function addXp(a: { xp: number; prog: any }, xp: number) {
  const p = prog(a);
  const before = levelOf(a.xp).level;
  a.xp += Math.max(0, Math.floor(xp));
  const after = levelOf(a.xp).level;
  const ups: { level: number; reward: Gain }[] = [];
  if (p.levelPaid < before) p.levelPaid = before; // levels reached before the economy existed pay nothing
  for (let lv = p.levelPaid + 1; lv <= after; lv++) { const r = FREE_ALL ? {} : LEVEL_REWARD(lv); give(p, r); ups.push({ level: lv, reward: r }); }
  p.levelPaid = Math.max(p.levelPaid, after);
  return ups;
}

// ---------------------------------------------------------------- login calendar
export function loginState(p: Prog, now = Date.now()) {
  return { day: p.login.day, canClaim: p.login.last !== today(now), rewards: LOGIN_DAYS.map(freeGain) };
}
export function claimLogin(p: Prog, now = Date.now()) {
  if (p.login.last === today(now)) return { error: 'Already claimed today. Come back tomorrow! · รับแล้ววันนี้' };
  const r = LOGIN_DAYS[p.login.day % 7];
  give(p, r);
  const day = p.login.day;
  p.login = { last: today(now), day: (p.login.day + 1) % 7 };
  return { ok: true, day, reward: freeGain(r) };
}

// ---------------------------------------------------------------- missions
export type GameEvent = { pvp: boolean; ranked?: boolean; won: boolean | null; bot?: string; color?: string };
export function progress(p: Prog, e: GameEvent) {
  rollDay(p);
  const done: string[] = [];
  for (const m of p.daily.missions) {
    const def = MISSIONS[m.id];
    if (!def || m.got >= def.n) continue;
    const hit = m.id === 'play3' || (m.id === 'win2' && e.won) || (m.id === 'winpvp' && e.pvp && e.won) || (m.id === 'ranked1' && e.ranked)
      || (m.id === 'hardbot' && e.bot === 'hard' && e.won) || (e.color && COLOR_MISSION[e.color] === m.id);
    if (hit) { m.got++; if (m.got >= def.n) done.push(m.id); }
  }
  return done;
}
export function claimMission(p: Prog, i: number) {
  rollDay(p);
  const m = p.daily.missions[i];
  if (!m) return { error: 'No such mission.' };
  const def = MISSIONS[m.id];
  if (m.claimed) return { error: 'Already claimed. · รับแล้ว' };
  if (m.got < def.n) return { error: 'Not finished yet. · ยังทำไม่ครบ' };
  m.claimed = true; give(p, { coins: def.coins });
  return { ok: true, reward: freeGain({ coins: def.coins }) };
}
export function rerollMission(p: Prog, i: number) {
  rollDay(p);
  const m = p.daily.missions[i];
  if (!m) return { error: 'No such mission.' };
  if (p.daily.rerolled) return { error: 'One re-roll a day. · เปลี่ยนได้วันละครั้ง' };
  if (m.claimed || m.got > 0) return { error: 'Only an untouched mission can be changed.' };
  const ids = Object.keys(MISSIONS).filter((id) => !p.daily.missions.some((x) => x.id === id));
  p.daily.missions[i] = { id: ids[rnd(ids.length)], got: 0, claimed: false };
  p.daily.rerolled = true;
  return { ok: true };
}
export const missionsView = (p: Prog) => p.daily.missions.map((m) => ({ ...m, ...MISSIONS[m.id], ...(FREE_ALL ? { coins: 0, xp: freeGain({ coins: MISSIONS[m.id]?.coins || 0 }).xp || 0 } : {}) }));

// ---------------------------------------------------------------- owned cards
// Owning a card = owning any print with that name (same-name cards are the same card in this game).
export function ownedByName(p: Prog, cat: Catalog) {
  const by = new Map<string, number>();
  if (FREE_ALL) { for (const nm of cat.nameOf.values()) by.set(nm, 99); return by; }
  for (const [code, n] of Object.entries(p.cards)) { const nm = cat.nameOf.get(code); if (nm) by.set(nm, (by.get(nm) || 0) + n); }
  return by;
}
// The cards of a deck the player doesn't own enough of ([] = fully owned). LIFE cards and tokens are free.
export function missingCards(p: Prog, cat: Catalog, deck: any): { name: string; need: number; have: number }[] {
  if (FREE_ALL) return [];
  const need = new Map<string, number>();
  for (const c of [...(deck.main || []), ...(deck.side || [])]) {
    const row = cat.byCode.get(String(c.print));
    if (!row || row.type === 'Life' || row.type === 'Token') continue;
    need.set(row.name, (need.get(row.name) || 0) + Number(c.qty || 0));
  }
  const have = ownedByName(p, cat), out: { name: string; need: number; have: number }[] = [];
  for (const [name, n] of need) if ((have.get(name) || 0) < n) out.push({ name, need: n, have: have.get(name) || 0 });
  return out;
}
// add a card; beyond its copy limit it becomes dust
function addCard(p: Prog, cat: Catalog, code: string, rarity: string): { code: string; rarity: string; dust?: number; isNew?: boolean } {
  const row = cat.byCode.get(code)!;
  const have = p.cards[code] || 0;
  if (have >= row.limit) { const d = DUST_GET[rarity] || 5; p.dust += d; return { code, rarity, dust: d }; }
  p.cards[code] = have + 1;
  return { code, rarity, isNew: have === 0 };
}

// ---------------------------------------------------------------- packs
// 6 cards (user, 2026-11-03): 4 commons, 1 rare (R, or SR in sets without R), 1 top slot (SCR 2.5%, UR 7.5%, SR 20%,
// else R); the set's best rarity (SCR, or UR where a set has no SCR) is guaranteed by the 40th pack.
// Packs: BT01-BT12, KD01-KD04 and PROMO (series PRMO).
export const ODDS = { top: { SCR: 0.025, UR: 0.075, SR: 0.2 }, pity: 40, cards: 6 };
const bestOf = (rows: CardRow[]) => ['SCR', 'UR', 'SR', 'R', 'C'].find((r) => rows.some((x) => x.rarity === r)) || 'C';
// shop tabs (user 2026-11-06): BT = 'booster', CC/ODY = 'special', KD = 'kd' (a whole deck, see buyKd), PRMO = 'promo'
export const packKind = (set: string) => (set.startsWith('BT') ? 'booster' : /^(CC|ODY|B2S)/.test(set) ? 'special' : set.startsWith('KD') ? 'kd' : 'promo');
export const RECOMMENDED = ['BT12', 'SD09', 'CC03'];
const kdsOf = (p?: Prog): string[] => (p ? ((p as any).kds ??= []) : []);
export const packName = (set: string) => (set === 'PRMO' ? 'PROMO' : set);
export function packInfo(cat: Catalog, p?: Prog) {
  return [...cat.sets.keys()].sort().map((set) => ({
    set, name: packName(set), kind: packKind(set), owned: set.startsWith('KD') ? kdsOf(p).includes(set) : undefined,
    cards: cat.sets.get(set)!.length, perPack: ODDS.cards, price: packPrice(set), forSale: !SHOP_CLOSED.has(set), pity: ODDS.pity, sinceScr: p ? p.pity[set] || 0 : 0, best: bestOf(cat.sets.get(set)!),
    odds: { common: '4 cards', rare: '1 card R or better', top: 'SCR 2.5% · UR 7.5% · SR 20% · R 70% (a rarity the set lacks drops to the next one)', scrPity: `${bestOf(cat.sets.get(set)!)} guaranteed by pack ${ODDS.pity}` },
  } as any)).concat(SOON_PACKS.filter((s) => !cat.sets.has(s)).map((set) => ({ set, name: set, kind: packKind(set), soon: true, forSale: false, price: packPrice(set), cards: 0, perPack: ODDS.cards })));
}
function pickOf(rows: CardRow[], rarities: string[]): CardRow | null {
  for (const r of rarities) { const xs = rows.filter((x) => x.rarity === r); if (xs.length) return xs[rnd(xs.length)]; }
  return rows.length ? rows[rnd(rows.length)] : null;
}
export function openPacks(p: Prog, cat: Catalog, set: string, count: number, pay: 'coins' | 'ticket' | 'free' | 'inv') {
  rollDay(p);
  const rows = cat.sets.get(set);
  if (!rows) return { error: 'No such pack. · ไม่มีซองนี้' };
  count = Math.max(1, Math.min(10, Math.floor(count) || 1));
  if (pay !== 'inv' && SHOP_CLOSED.has(set)) return { error: 'This pack is a reward only. · ซองนี้ได้จากรางวัลเท่านั้น' };
  if (pay === 'free') {
    if (p.daily.freePack) return { error: 'Today\'s free pack is opened. · รับซองฟรีวันนี้แล้ว' };
    count = 1; p.daily.freePack = true;
  } else if (pay === 'inv') {
    const inv = (p as any).inv ??= {};
    if ((inv[set] || 0) < count) return { error: 'You have no unopened packs of this set. · ไม่มีซองนี้ในคลัง' };
    inv[set] -= count; if (!inv[set]) delete inv[set];
  } else if (pay === 'ticket') {
    if (p.tickets < count) return { error: 'Not enough pack tickets. · ตั๋วไม่พอ' };
    p.tickets -= count;
  } else {
    if (p.coins < packPrice(set) * count) return { error: 'Not enough coins. · เหรียญไม่พอ' };
    p.coins -= packPrice(set) * count;
  }
  const packs: any[] = [];
  for (let k = 0; k < count; k++) {
    p.packs++;
    const pulls: CardRow[] = [];
    for (let i = 0; i < 4; i++) pulls.push(pickOf(rows, ['C', 'R', 'SR'])!); // sets without commons (CC) give their lowest rarity
    pulls.push(pickOf(rows, ['R', 'SR', 'C'].filter((r) => rows.filter((x) => x.rarity === r).length >= 3))!); // a rarity with 1-2 cards (ODY1 has 1 R) is skipped, or every pack would hold the same card
    const since = (p.pity[set] || 0) + 1;
    const x = Math.random();
    let top = x < ODDS.top.SCR ? 'SCR' : x < ODDS.top.SCR + ODDS.top.UR ? 'UR' : x < ODDS.top.SCR + ODDS.top.UR + ODDS.top.SR ? 'SR' : 'R';
    const best = bestOf(rows);
    if (since >= ODDS.pity) top = best;
    const order = ['SCR', 'UR', 'SR', 'R', 'C'];
    pulls.push(pickOf(rows, order.slice(order.indexOf(top)))!);
    p.pity[set] = pulls.some((c) => c.rarity === best) ? 0 : since;
    packs.push(pulls.map((c) => addCard(p, cat, c.code, c.rarity)));
  }
  return { ok: true, set, packs, pityLeft: ODDS.pity - (p.pity[set] || 0) };
}
export function craft(p: Prog, cat: Catalog, code: string) {
  const row = cat.byCode.get(code);
  if (!row || row.type === 'Life' || row.type === 'Token') return { error: 'That card can\'t be crafted.' };
  const cost = DUST_COST[cat.lowest.get(code) || 'C'] || 20;
  if ((p.cards[code] || 0) >= row.limit) return { error: 'You already have the most copies. · มีครบแล้ว' };
  if (p.dust < cost) return { error: `Needs ${cost} dust. · เศษการ์ดไม่พอ` };
  p.dust -= cost; p.cards[code] = (p.cards[code] || 0) + 1;
  return { ok: true, code, cost };
}
// starter decks (SD sets): 1 at the start, 2 more at level 5 and 10. Every card of the set, up to 4 copies.
export function claimStarter(a: { xp: number; prog: any }, cat: Catalog, raw: any[], set: string) {
  const p = prog(a);
  if (!SHOP.starterSets.includes(set)) return { error: 'Pick a starter deck (SD01-SD09).' };
  if (p.starters.includes(set)) return { error: 'You already have this starter deck.' };
  if (p.starters.length >= 1) return { error: 'Your free starter deck is taken. Buy more in the Shop. · ซื้อเพิ่มได้ที่ร้าน' };
  const codes = [...new Set(raw.filter((c) => c.series === set && c.type !== 'Life' && c.type !== 'Token').map((c) => String(c.code)))];
  for (const c of codes) p.cards[c] = Math.max(p.cards[c] || 0, Math.min(4, cat.byCode.get(c)?.limit || 4));
  p.starters.push(set);
  return { ok: true, set, cards: codes.length };
}

// ---------------------------------------------------------------- rewards for a finished game
// One account's result. coinsOk = the deck was all owned cards (hybrid rule); bot games are capped per day.
export function gameReward(a: { xp: number; prog: any }, e: GameEvent & { coinsOk: boolean }) {
  const p = prog(a);
  rollDay(p);
  let xp = 0, coins = 0;
  if (e.pvp) { const r = e.won === null ? PVP.draw : e.won ? PVP.win : PVP.loss; xp = r.xp; coins = r.coins; }
  else {
    const r = e.won ? BOT.win[e.bot || 'easy'] || BOT.win.easy : BOT.loss;
    xp = Math.max(0, Math.min(r.xp, BOT.capXp - p.bot.xp)); coins = Math.max(0, Math.min(r.coins, BOT.capCoins - p.bot.coins));
    p.bot.xp += xp; p.bot.coins += coins; p.bot.games++;
  }
  // user 2026-11-27: coins and EXP no longer need owned cards (any deck pays); Ranked keeps its owned-cards rule
  { const d = p.daily as any; d.duelCoins ??= 0; coins = Math.max(0, Math.min(coins, BOT.duelCoinsDay - d.duelCoins)); d.duelCoins += coins; }
  if (FREE_ALL) coins = 0; // 2026-12-15: nothing to buy any more, so games pay EXP only (Game modes hid the wallet)
  let firstWin = false;
  if (e.won && coins > 0 && !p.daily.firstWin) { p.daily.firstWin = true; firstWin = true; } // 2026-11-26: no x2 any more (wins pay 500 / 700 flat)
  give(p, { coins });
  const done = progress(p, e);
  const ups = addXp(a, xp);
  passXp(p, xp); // free season pass (2026-11-06)
  if (e.pvp && !(e as any).ranked) firstWeekDone(p, 'casual');
  return { xp, coins, firstWin, levelUps: ups, missionsDone: done, level: levelOf(a.xp), coinsNote: '' };
}

// ranked: Elo for matchmaking (hidden), points for the badge; Bronze and Silver never drop below their floor
export function rankedResult(a: { rank_pts: number; mmr: number; season: string; prog: any }, oppMmr: number, won: boolean | null) {
  const p = prog(a);
  const exp = 1 / (1 + 10 ** ((oppMmr - a.mmr) / 400));
  const score = won === null ? 0.5 : won ? 1 : 0;
  const mmrDelta = Math.round(32 * (score - exp));
  a.mmr += mmrDelta;
  const before = a.rank_pts, t = tierOf(before);
  let pts = before + (won === null ? 0 : won ? RANK.win : -RANK.loss);
  if (t.index <= 1) pts = Math.max(pts, t.floor);
  a.rank_pts = Math.max(0, pts);
  p.rank.games++; if (won) p.rank.wins++;
  p.rank.best = Math.max(p.rank.best, a.rank_pts);
  const after = tierOf(a.rank_pts);
  return { pts: a.rank_pts - before, total: a.rank_pts, tier: after.name, promoted: after.index > t.index || (after.index === t.index && after.step < t.step), demoted: after.index < t.index };
}
// a new season: rewards for last season's best tier, then a soft reset (one tier down)
export function seasonCheck(a: { rank_pts: number; season: string; prog: any }, now = Date.now()) {
  const p = prog(a), s = seasonOf(now);
  if (a.season === s) return null;
  let reward: any = null;
  if (a.season && p.rank.games > 0) {
    const best = tierOf(p.rank.best);
    reward = { coins: 200 * (best.index + 1), tickets: best.index + 1, icon: `season-${a.season}-${best.tier.toLowerCase()}` };
    give(p, reward); reward = freeGain(reward);
    p.rank.last = { season: a.season, best: p.rank.best, reward };
  }
  const t = tierOf(a.rank_pts);
  a.rank_pts = Math.max(0, (t.index - 1) * 300);
  a.season = s;
  p.rank = { season: s, best: a.rank_pts, games: 0, wins: 0, last: p.rank.last };
  return reward;
}

// one-time start gift for every account (the first time the economy sees it): coins + tickets
export function startGift(p: Prog) {
  if (p.gift) return null;
  p.gift = true;
  const g = { coins: 500, tickets: 10 };
  give(p, g);
  return freeGain(g);
}

// ---------------------------------------------------------------- name banner (user pick P2, 2026-11-03)
// Slanted nameplate: icon, name, earned title, rank badge. Banner colour and frame unlock with level; titles are
// earned by level, best rank and online wins. Chosen ones live in prog.title / prog.banner / prog.frame.
export const BANNERS = [
  { id: 'plain', level: 1 }, { id: 'red', level: 3 }, { id: 'blue', level: 5 }, { id: 'green', level: 7 }, { id: 'purple', level: 10 },
  { id: 'gold', level: 15 }, { id: 'black', level: 20 }, { id: 'rainbow', level: 30 },
];
export const FRAMES = [{ id: 'none', level: 1 }, { id: 'bronze', level: 5 }, { id: 'silver', level: 10 }, { id: 'gold', level: 20 }, { id: 'diamond', level: 40 }];
export const TITLES: { id: string; name: string; level?: number; rank?: number; wins?: number }[] = [
  { id: 'rookie', name: 'Rookie · มือใหม่', level: 1 }, { id: 'duelist', name: 'Duelist · นักดวล', level: 5 },
  { id: 'veteran', name: 'Veteran · ทหารผ่านศึก', level: 10 }, { id: 'champion', name: 'Champion · แชมป์', level: 20 },
  { id: 'legend', name: 'Legend · ตำนาน', level: 40 },
  { id: 'gold', name: 'Gold Duelist · นักดวลทองคำ', rank: 2 }, { id: 'diamond', name: 'Diamond Mind · จิตเพชร', rank: 4 },
  { id: 'master', name: 'Master of Talingchan · เจ้าแห่งตลิ่งชัน', rank: 5 },
  { id: 'win10', name: 'Winner · ผู้ชนะ', wins: 10 }, { id: 'win100', name: 'Hundred Wins · ร้อยชัย', wins: 100 },
];
export function bannerView(a: { xp: number; wins: number; prog: any }) {
  const p = prog(a) as any, lv = levelOf(a.xp).level, best = tierOf(p.rank.best || 0).index;
  const titles = TITLES.filter((t) => (t.level ? lv >= t.level : true) && (t.rank !== undefined ? best >= t.rank : true) && (t.wins ? a.wins >= t.wins : true));
  const banners = BANNERS.filter((b) => lv >= b.level), frames = FRAMES.filter((f) => lv >= f.level);
  const pick = (id: string, list: { id: string }[]) => (list.some((x) => x.id === id) ? id : list[0].id);
  const title = titles.find((t) => t.id === pick(p.title, titles))!;
  return {
    title: title.id, titleName: title.name, banner: pick(p.banner, banners), frame: pick(p.frame, frames),
    unlocked: { titles: titles.map((t) => ({ id: t.id, name: t.name })), banners: banners.map((b) => b.id), frames: frames.map((f) => f.id) },
    locked: { banners: BANNERS.filter((b) => lv < b.level), frames: FRAMES.filter((f) => lv < f.level), titles: TITLES.filter((t) => !titles.includes(t)) },
  };
}
// set any of title/banner/frame; refuses ones not unlocked yet
export function setBanner(a: { xp: number; wins: number; prog: any }, b: { title?: any; banner?: any; frame?: any }) {
  const p = prog(a) as any, v = bannerView(a);
  for (const [k, list] of [['title', v.unlocked.titles.map((t) => t.id)], ['banner', v.unlocked.banners], ['frame', v.unlocked.frames]] as const) {
    if (b[k] === undefined) continue;
    if (!list.includes(String(b[k]))) return { error: `That ${k} is not unlocked yet. · ยังไม่ปลดล็อก` };
    p[k] = String(b[k]);
  }
  return { ok: true };
}

// ---------------------------------------------------------------- shop (user, 2026-11-03)
// Packs bought in the shop go to the pack inventory (prog.inv {set: n}) and are opened later in the Collection room
// (openPacks pay 'inv'). Starter decks SD01-SD09: each bought once (the first one is free in the welcome flow).
export const SHOP = { starterPrice: 600, starterSets: ['SD01', 'SD02', 'SD03', 'SD04', 'SD05', 'SD06', 'SD07', 'SD08', 'SD09'] };
export function buyPacks(p: Prog, cat: Catalog, set: string, count: number, pay: 'coins' | 'ticket') {
  if (!cat.sets.has(set)) return { error: 'No such pack. · ไม่มีซองนี้' };
  if (set.startsWith('KD')) return buyKd(p, cat, set, pay);
  if (SHOP_CLOSED.has(set)) return { error: 'This pack is a reward only. · ซองนี้ได้จากรางวัลเท่านั้น' };
  count = Math.max(1, Math.min(10, Math.floor(count) || 1));
  if (pay === 'ticket') { if (p.tickets < count) return { error: 'Not enough pack tickets. · ตั๋วไม่พอ' }; p.tickets -= count; }
  else { if (p.coins < packPrice(set) * count) return { error: 'Not enough coins. · เหรียญไม่พอ' }; p.coins -= packPrice(set) * count; }
  const inv = (p as any).inv ??= {};
  inv[set] = (inv[set] || 0) + count;
  return { ok: true, set, count, inv };
}
// KD decks (user 2026-11-06): buying one gives every card of that deck at full deck count (like a starter), once each.
export function buyKd(p: Prog, cat: Catalog, set: string, pay: 'coins' | 'ticket' = 'coins') {
  const rows = cat.sets.get(set);
  if (!rows || !set.startsWith('KD')) return { error: 'No such deck. · ไม่มีเด็คนี้' };
  const own = kdsOf(p);
  if (own.includes(set)) return { error: 'You already have this deck. · มีแล้ว' };
  if (pay === 'ticket') return { error: 'KD decks are bought with coins. · ซื้อด้วยเหรียญเท่านั้น' };
  if (p.coins < packPrice(set)) return { error: 'Not enough coins. · เหรียญไม่พอ' };
  p.coins -= packPrice(set);
  const codes = [...new Set(rows.map((r) => r.code))];
  for (const c of codes) p.cards[c] = Math.max(p.cards[c] || 0, Math.min(4, cat.byCode.get(c)?.limit || 4));
  own.push(set);
  return { ok: true, set, deck: true, cards: codes.length, kds: own };
}
export function buyStarter(a: { xp: number; prog: any }, cat: Catalog, raw: any[], set: string) {
  const p = prog(a);
  if (!SHOP.starterSets.includes(set)) return { error: 'This starter deck is not for sale yet. · ยังไม่เปิดขาย' };
  if (p.starters.includes(set)) return { error: 'You already have this starter deck. · มีแล้ว' };
  if (p.coins < starterPrice(set)) return { error: 'Not enough coins. · เหรียญไม่พอ' };
  p.coins -= starterPrice(set);
  const codes = [...new Set(raw.filter((c) => c.series === set && c.type !== 'Life' && c.type !== 'Token').map((c) => String(c.code)))];
  for (const c of codes) p.cards[c] = Math.max(p.cards[c] || 0, Math.min(4, cat.byCode.get(c)?.limit || 4));
  p.starters.push(set);
  return { ok: true, set, cards: codes.length };
}

// ---------------------------------------------------------------- weekly draw (once a week, Monday-based, Thai time)
export const WEEKLY = [
  { w: 40, g: { coins: 100 } }, { w: 25, g: { coins: 200 } }, { w: 15, g: { tickets: 1 } }, { w: 10, g: { dust: 100 } },
  { w: 6, g: { coins: 500 } }, { w: 3, g: { tickets: 3 } }, { w: 1, g: { tickets: 10 } },
];
export function weekOf(now = Date.now()) { const t = new Date(now + 7 * 3600e3); const day = (t.getUTCDay() + 6) % 7; const mon = new Date(t.getTime() - day * 864e5); return mon.toISOString().slice(0, 10); }
export function weeklyDraw(p: Prog) {
  const pp = p as any, wk = weekOf();
  if (pp.weekly === wk) return { error: 'Already drawn this week. · สัปดาห์นี้จับแล้ว' };
  const total = WEEKLY.reduce((x, y) => x + y.w, 0);
  let r = rnd(total), pick = WEEKLY[0];
  for (const x of WEEKLY) { if (r < x.w) { pick = x; break; } r -= x.w; }
  pp.weekly = wk; give(p, pick.g);
  return { ok: true, reward: pick.g, week: wk };
}

// ---------------------------------------------------------------- friends (prog.friends {list, in, out}: account ids)
export function friendsOf(p: Prog) { const f = ((p as any).friends ??= { list: [], in: [], out: [] }); return f as { list: string[]; in: string[]; out: string[] }; }
export const FRIEND_MAX = 100;

// ---------------------------------------------------------------- playable characters (user, 2026-11-03)
// Every account starts with only c51 แก๊ง SUPER CARD; the others are bought once in the shop. Price by deck strength
// (character number = strength, c01 strongest): c01-c10 3000, c11-c20 2500, c21-c30 2000, c31-c40 1500, c41-c50 1000,
// c52-c54 2000. Profile pictures stay free; the character you play as in online rooms and Ranked must be owned.
// (Same ids as godot/characters/characters.json.)
// user 2026-11-06: every character costs 2,000 coins (c51 stays free).
export const FREE_CHAR = 'c51';
// user 2026-12-15: no shop and no items; every card and every character is free for every player (Ranked too).
// FREE_ALL=0 brings back owned cards/characters and the shop; players' bought cards, packs and coins are kept either way.
export const FREE_ALL = process.env.FREE_ALL !== '0';
export const CHARACTERS: { id: string; name: string; price: number }[] = [
  { id: 'c51', name: "แก๊งSUPER CARD", price: 0 },
  { id: 'c01', name: "สุครีพ", price: 2000 },
  { id: 'c02', name: "มณโฑ", price: 2000 },
  { id: 'c03', name: "ชิโยเมะ", price: 2000 },
  { id: 'c04', name: "นัท", price: 2000 },
  { id: 'c05', name: "เมฟิสโต้", price: 2000 },
  { id: 'c06', name: "รัททาทุย", price: 2000 },
  { id: 'c07', name: "เป้อ", price: 2000 },
  { id: 'c08', name: "วี", price: 2000 },
  { id: 'c09', name: "โฟเบีย", price: 2000 },
  { id: 'c10', name: "ขวัญตา", price: 2000 },
  { id: 'c11', name: "คลีปเปอร์", price: 2000 },
  { id: 'c12', name: "จอมเวทย์ กาลู", price: 2000 },
  { id: 'c13', name: "Watson", price: 2000 },
  { id: 'c14', name: "AI", price: 2000 },
  { id: 'c15', name: "มีมมิ", price: 2000 },
  { id: 'c16', name: "เพมมุ", price: 2000 },
  { id: 'c17', name: "เนฟิเรีย", price: 2000 },
  { id: 'c18', name: "สวีนนีย์", price: 2000 },
  { id: 'c19', name: "ซีเวีย", price: 2000 },
  { id: 'c20', name: "ซีเกิร์ด", price: 2000 },
  { id: 'c21', name: "ซันนี่", price: 2000 },
  { id: 'c22', name: "วาริช", price: 2000 },
  { id: 'c23', name: "เวหา", price: 2000 },
  { id: 'c53', name: "กัปตัน เชิดชัย", price: 2000 },
  { id: 'c25', name: "ปื้ด", price: 2000 },
  { id: 'c26', name: "กุ่ย นาย ฮอล", price: 2000 },
  { id: 'c27', name: "น้อง อานิมะ", price: 2000 },
  { id: 'c28', name: "อินาริ", price: 2000 },
  { id: 'c29', name: "บ่าวจุ้ย", price: 2000 },
  { id: 'c30', name: "ไท", price: 2000 },
  { id: 'c31', name: "อาเธอร์", price: 2000 },
  { id: 'c32', name: "ครีเอเทีย", price: 2000 },
  { id: 'c33', name: "ถัง จือหลิง", price: 2000 },
  { id: 'c34', name: "เจมส์", price: 2000 },
  { id: 'c35', name: "ภูติผลไม้ แตงกวา", price: 2000 },
  { id: 'c36', name: "วอเตอร์แมน", price: 2000 },
  { id: 'c37', name: "ฟรีแลนซ์", price: 2000 },
  { id: 'c38', name: "อาจารย์", price: 2000 },
  { id: 'c39', name: "หลิงฉี", price: 2000 },
  { id: 'c40', name: "จีน", price: 2000 },
  { id: 'c41', name: "โจโฉ", price: 2000 },
  { id: 'c42', name: "เล่าปี่", price: 2000 },
  { id: 'c43', name: "ซุนกวน", price: 2000 },
  { id: 'c44', name: "Linux", price: 2000 },
  { id: 'c45', name: "อลัน", price: 2000 },
  { id: 'c46', name: "มินามิ โคทาโร่", price: 2000 },
  { id: 'c47', name: "ลิโป้", price: 2000 },
  { id: 'c48', name: "ตำรวจ", price: 2000 },
  { id: 'c49', name: "แบงค์", price: 2000 },
  { id: 'c50', name: "ซินแส", price: 2000 },
  { id: 'c54', name: "HHKP", price: 2000 },
  { id: 'c52', name: "agent smooth", price: 2000 },
];
const CHAR_BY_ID = new Map(CHARACTERS.map((c) => [c.id, c]));
export function charsOf(p: Prog): string[] {
  if (FREE_ALL) return CHARACTERS.map((c) => c.id);
  const pp = p as any; pp.chars ??= [FREE_CHAR]; if (!pp.chars.includes(FREE_CHAR)) pp.chars.unshift(FREE_CHAR); return pp.chars; }
export function charShop(p: Prog) { const own = charsOf(p); return CHARACTERS.map((c) => ({ ...c, owned: own.includes(c.id) })); }
export function buyCharacter(p: Prog, id: string) {
  const c = CHAR_BY_ID.get(id);
  if (!c) return { error: 'No such character.' };
  const own = charsOf(p);
  if (own.includes(id)) return { error: 'You already have this character. · มีแล้ว' };
  if (p.coins < c.price) return { error: 'Not enough coins. · เหรียญไม่พอ' };
  p.coins -= c.price; own.push(id);
  return { ok: true, id, chars: own };
}
// the character a player may use: owned (or the free one); unknown/unowned -> c51
export function usableChar(p: Prog | null, want: string): string {
  if (!CHAR_BY_ID.has(want)) return FREE_CHAR;
  if (want === FREE_CHAR || FREE_ALL) return want;
  return p && charsOf(p).includes(want) ? want : FREE_CHAR;
}

// ---------------------------------------------------------------- 2026-11-06 approved upgrades: wishlist, free season pass, first week
// Wishlist: prog.wish = card codes (max 200). best = the packs on sale holding the most wished cards you still lack.
export const WISH_MAX = 200;
const wishOf = (p: Prog): string[] => ((p as any).wish ??= []);
export function setWish(p: Prog, cat: Catalog, code: string, on: boolean) {
  const w = wishOf(p);
  if (!cat.byCode.has(code)) return { error: 'No such card.' };
  const i = w.indexOf(code);
  if (on && i < 0) { if (w.length >= WISH_MAX) return { error: `Wishlist is full (${WISH_MAX}). · วิชลิสต์เต็ม` }; w.push(code); }
  if (!on && i >= 0) w.splice(i, 1);
  return { ok: true, codes: w };
}
export function wishView(p: Prog, cat: Catalog) {
  const w = wishOf(p), count = new Map<string, number>();
  for (const code of w) {
    const row = cat.byCode.get(code);
    if (!row || (p.cards[code] || 0) >= row.limit) continue;
    for (const [set, rows] of cat.sets) if (!SHOP_CLOSED.has(set) && rows.some((r) => r.code === code)) count.set(set, (count.get(set) || 0) + 1);
  }
  const best = [...count.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 3).map(([set, n]) => ({ set, name: packName(set), kind: packKind(set), count: n }));
  return { ok: true, codes: w, best };
}

// Free season pass (no real money): one track per month (seasonOf), 30 levels, 200 pass XP each. Pass XP = the EXP
// every game gives (bot, casual, Ranked). Rewards are claimed one by one.
export const PASS = { levels: 30, xpPer: 200 };
export const PASS_REWARD = (lv: number): Gain =>
  lv === 30 ? { coins: 500, tickets: 5, packs: { PRMO: 1 } } : lv % 10 === 0 ? { coins: 300, packs: { PRMO: 1 } } : lv % 5 === 0 ? { tickets: 2 } : lv % 2 ? { coins: 100 } : { dust: 50 };
function passOf(p: Prog, now = Date.now()) {
  const pp = p as any, s = seasonOf(now);
  if (!pp.pass || pp.pass.season !== s) pp.pass = { season: s, xp: 0, claimed: [] };
  return pp.pass as { season: string; xp: number; claimed: number[] };
}
export function passXp(p: Prog, xp: number) { const ps = passOf(p); ps.xp = Math.min(PASS.levels * PASS.xpPer, ps.xp + Math.max(0, Math.floor(xp))); }
export function passView(p: Prog) {
  const ps = passOf(p), level = Math.floor(ps.xp / PASS.xpPer);
  return {
    season: ps.season, level, xp: ps.xp - level * PASS.xpPer, xpNext: level >= PASS.levels ? 0 : PASS.xpPer, totalXp: ps.xp, levels: PASS.levels,
    rewards: Array.from({ length: PASS.levels }, (_, i) => ({ lv: i + 1, gain: freeGain(PASS_REWARD(i + 1)), claimed: ps.claimed.includes(i + 1), ready: level >= i + 1 && !ps.claimed.includes(i + 1) })),
  };
}
export function claimPass(p: Prog, lv: number) {
  const ps = passOf(p), level = Math.floor(ps.xp / PASS.xpPer);
  if (!(lv >= 1 && lv <= PASS.levels)) return { error: 'No such level.' };
  if (lv > level) return { error: 'Not reached yet. · ยังไม่ถึงเลเวลนี้' };
  if (ps.claimed.includes(lv)) return { error: 'Already claimed. · รับแล้ว' };
  ps.claimed.push(lv); give(p, PASS_REWARD(lv));
  return { ok: true, lv, gain: freeGain(PASS_REWARD(lv)) };
}

// Guided first week: day 1 tutorial duel, "build your first deck", "play a casual game", day 7 big reward.
export const FIRST_WEEK: { id: string; text: string; gain: Gain; day?: number }[] = [
  { id: 'tutorial', text: 'Finish the tutorial duel · เล่นบทเรียนให้จบ', gain: { coins: 200 } },
  { id: 'deck', text: 'Build and save your first deck · สร้างและบันทึกเด็คแรก', gain: { coins: 200, tickets: 1 } },
  { id: 'casual', text: 'Play a casual game with a friend · เล่นแคชชวลกับเพื่อน', gain: { coins: 300, tickets: 1 } },
  { id: 'day7', text: 'Come back on day 7 · กลับมาในวันที่ 7', gain: { coins: 500, packs: { PRMO: 1 } }, day: 7 },
];
const fwOf = (p: Prog) => ((p as any).fw ??= { done: [], claimed: [] }) as { done: string[]; claimed: string[] };
export function firstWeekDone(p: Prog, id: string) { const f = fwOf(p); if (FIRST_WEEK.some((s) => s.id === id && !s.day) && !f.done.includes(id)) f.done.push(id); }
export function firstWeekView(p: Prog, created: string, now = Date.now()) {
  const f = fwOf(p), day = Math.max(1, Math.floor((now - (Date.parse(created) || now)) / 864e5) + 1);
  return { ok: true, day, steps: FIRST_WEEK.map((s) => ({ id: s.id, text: s.text, gain: freeGain(s.gain), done: s.day ? day >= s.day : f.done.includes(s.id), claimed: f.claimed.includes(s.id) })) };
}
export function claimFirstWeek(p: Prog, created: string, id: string, now = Date.now()) {
  const st = firstWeekView(p, created, now).steps.find((s) => s.id === id);
  if (!st) return { error: 'No such step.' };
  if (!st.done) return { error: 'Not done yet. · ยังไม่สำเร็จ' };
  if (st.claimed) return { error: 'Already claimed. · รับแล้ว' };
  fwOf(p).claimed.push(id); give(p, st.gain); // st.gain is already freeGain'd; give() converts again only when it has coins
  return { ok: true, id, gain: st.gain };
}
export const PROMO_SOURCES = ['Every level up · ทุกครั้งที่เลเวลอัป', 'Login day 7 · ล็อกอินวันที่ 7', 'Season pass levels 10, 20, 30 · พาสระดับ 10, 20, 30', 'First week day 7 · สัปดาห์แรกวันที่ 7', 'Tournaments · ทัวร์นาเมนต์'];

// 2026-11-12 (user): winning against an NPC/bot gives a 20% chance of one random Common promo card (PRMO, rarity C)
export const BOT_PROMO_CHANCE = Number(process.env.BOT_PROMO_CHANCE ?? 0.2);
export function botPromo(p: Prog, cat: Catalog, chance = BOT_PROMO_CHANCE) {
  if (FREE_ALL) return null; // every card is free: no promo drops
  if (Math.random() >= chance) return null;
  const rows = (cat.sets.get('PRMO') || []).filter((r) => r.rarity === 'C');
  if (!rows.length) return null;
  const r = rows[rnd(rows.length)];
  return addCard(p, cat, r.code, r.rarity);
}
