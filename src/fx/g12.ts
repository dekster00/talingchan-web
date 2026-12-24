// Card effects for BT13 (first 25 cards, added 2026-12-24 from the user's pictures).
// แมวสฟิงซ์ จอมทำลายล้าง (BT13-059) has no ability text.
import type { Card, Game, PID } from '../types.ts';
import type { Fx, HandAct } from '../cards.ts';
import { FX, value, best, pickN, mayDo, chooseMode, inMain, oppTargets, search } from '../cards.ts';
import {
  P, opp, power, draw, destroy, toHell, toHand, discard, summon, canPlaceAvatar, onceUsed, markOnce, keepValue,
  log, uniqueBlocked, symIs, colorIs, nameHas, scoutDeck, addToHand, addPower, withSource, attach, canWear, rest, lands, isLand,
  isLandOn, silenced, flipLifeCard, showCards, rand, cardText, textCost, summonAllowed,
} from '../engine.ts';

// ---------- helpers ----------
const isA = (c: Card) => c.def.type === 'Avatar' || c.def.type === 'Token';
const onField = (g: Game, c: Card) => P(g, c.ctrl).avatars.includes(c);
const act = (label: string, can: (g: Game) => boolean, run: (g: Game) => void): HandAct => ({ label, can, run });
/** The player picks one card (bot: best score). Mandatory unless optional. */
const pick1 = (xs: Card[], score: (x: Card) => number, title: string, optional = false): Card | null =>
  pickN(xs, 1, score, { title, optional })[0] || null;
/** A Land "name" (name contains it, as the cards quote it) is on the Land Zone, whoever played it. */
const landOn = (g: Game, name: string) => lands(g).some((l) => nameHas(l, name) && !silenced(g, l));
const ownLand = (g: Game, p: PID, name: string) => !!g.land && g.land.ctrl === p && g.land.def.name === name;

const CAMP = 'ค่ายบางระจัน';
const campText = (c: Card) => cardText(c).includes(CAMP);
const isCamp = (c: Card) => c.def.type === 'Construct' && (c.def.name === CAMP || !!c.def.aka?.includes(CAMP));
const hasCamp = (g: Game, p: PID) => P(g, p).mz.some(isCamp);
/** "[ทิ้งการ์ดบนมือเรา 1 ใบ]" of a ค่ายบางระจัน card: free while ไอ้ชิด อโยธยา Express is on our Avatar Zone. */
const chid = (g: Game, p: PID) => P(g, p).avatars.some((a) => a.def.name === 'ไอ้ชิด อโยธยา Express' && !silenced(g, a));
const canPayCamp = (g: Game, p: PID) => chid(g, p) || P(g, p).hand.length >= 1;
function payCamp(g: Game, p: PID, title: string): boolean {
  if (chid(g, p)) { log(g, 'ไอ้ชิด: the discard cost is waived'); return true; }
  // the bot throws นายขนมต้ม first: discarded this way he summons himself
  const d = pick1(P(g, p).hand, (x) => (x.def.name === KHANOMTOM && canPlaceAvatar(P(g, p)) ? 50 : 0) - keepValue(g, x), title);
  if (!d) return false;
  discard(g, p, d);
  return true;
}
const KHANOMTOM = 'นายขนมต้ม ยอดนักชก';

// ----- พระอิศวร / เขาไกรลาส -----
const KAILAS = 'เขาไกรลาส';
/** จุติ / สั่งใช้: an opposing Avatar gets POWER -n until end of turn (the bot prefers one it brings to exactly 0). */
function cut(g: Game, c: Card, n: number) {
  const kills = landOn(g, KAILAS);
  const t = best(oppTargets(g, c.ctrl, false), (a) => value(g, a) + (power(g, a) > 0 && power(g, a) <= n ? (kills ? 12 : 3) : 0));
  if (t) addPower(g, t, -n, 'turn', c);
}
/** While a "เขาไกรลาส" Land is out: an opposing Avatar brought to POWER 0 by a red {เทพ} Avatar's ability is destroyed. */
const kailasKill: Fx['onPowerZero'] = (g, self, t, src) => {
  if (!onField(g, self) || t.ctrl === self.ctrl || !onField(g, t) || !landOn(g, KAILAS)) return;
  if (!isA(src) || !symIs(src, 'เทพ') || !colorIs(src, 'แดง')) return;
  log(g, `${self.def.name}: ${t.def.name} was brought to POWER 0 and is destroyed`);
  destroy(g, t, self.ctrl);
};

// ----- I.S. -----
const PILOT = 'นักบิน I.S.';
const isIS = (c: Card) => isA(c) && nameHas(c, 'I.S.');
const isPilot = (c: Card) => isA(c) && nameHas(c, PILOT);
const pilotOf = (c: Card) => c.mods.find(isPilot) || null;
const onePilot: Fx['refuseMod'] = (g, self, mod) => isPilot(mod) && self.mods.some((m) => m !== mod && isPilot(m));
/** Granted by a pilot: when the wearer attacks, choose an opposing Avatar: it falls asleep. */
function pilotSleep(g: Game, w: Card) {
  withSource(w, () => {
    const t = pick1(P(g, opp(w.ctrl)).avatars, (a) => (a.asleep ? -100 : 0) + value(g, a), `${w.def.name}: put an opposing Avatar to sleep`);
    if (t) { rest(g, t); log(g, `${w.def.name}: ${t.def.name} falls asleep`); }
  });
}
/** "เทิร์นเรา: when this fights a sleeping Avatar" ("ทุกเทิร์น" while it wears a pilot). */
const vsSleeper = (self: number, foe: number): Fx['battle'] => (g, c, other) => {
  if (!isA(other) || !other.asleep || (g.active !== c.ctrl && !pilotOf(c))) return;
  if (self) addPower(g, c, self, 'turn', c);
  if (foe) addPower(g, other, foe, 'turn', c);
};
/** Lost a fight: the worn pilot may go back to its owner's hand (the Avatar itself is still destroyed). */
const savePilot: Fx['leaveGuard'] = (g, self, t, info) => {
  if (t !== self || info.how !== 'destroy' || !info.battle) return null;
  const m = pilotOf(self);
  if (m && mayDo(g, self, `return ${m.def.name} to hand`, true)) toHand(g, m);
  return null;
};
const NPILOT = 'N สุดยอดนักบิน I.S.';
const nTargets = (g: Game, p: PID, c: Card) => P(g, p).avatars.filter((a) => a !== c && symIs(a, 'หุ่นยนต์') && canWear(g, c, a));
const nWear = (g: Game, p: PID, c: Card): HandAct => act(`${NPILOT}: be worn by a {หุ่นยนต์} Avatar (uses the Modification right)`,
  (g2) => inMain(g2, p) && !P(g2, p).used.Modification && !onceUsed(g2, P(g2, p), 'npilot:' + c.uid) && nTargets(g2, p, c).length > 0,
  (g2) => {
    markOnce(g2, P(g2, p), 'npilot:' + c.uid);
    const w = pick1(nTargets(g2, p, c), (a) => (a.asleep ? 0 : 4) + (isIS(a) || nameHas(a, 'Overdose') ? 4 : 0) + power(g2, a), `${NPILOT}: choose the {หุ่นยนต์} Avatar that wears it`);
    if (!w) return;
    P(g2, p).used.Modification = true;
    for (const m of [...c.mods]) toHell(g2, m, { cost: true });
    if (attach(g2, c, w)) log(g2, `${w.def.name} wears ${NPILOT}`);
  });

// ----- โอลิมปัส -----
const OLYMPUS = 'โอลิมปัส', TEMPLE = 'วิหารโอลิมปัส';
const isOlym = (c: Card) => isA(c) && nameHas(c, OLYMPUS);
const gaiaOn = (g: Game, s: Card, t: Card) => t.ctrl === s.ctrl && onField(g, s) && onField(g, t) && isOlym(t) && landOn(g, TEMPLE);

// ----- มูลไนท์ -----
function moonScout(g: Game, c: Card) {
  scoutDeck(g, c.ctrl, 3, (top) => {
    const t = pick1(top.filter((x) => isA(x) && (nameHas(x, 'ฮีโร่') || nameHas(x, 'สิ่งปฏิกูล'))), (x) => keepValue(g, x) + x.def.power * 0.3, `${c.def.name}: take a "ฮีโร่" / "สิ่งปฏิกูล" Avatar`);
    if (t && addToHand(g, t, c.ctrl, { from: 'deck' })) top.splice(top.indexOf(t), 1);
  }, 'hell', c.def.name);
}

const surprise = (g: Game, p: PID, c: Card) => P(g, p).hand.filter((x) => x !== c);
const canCome = (g: Game, p: PID, x: Card) => isA(x) && canPlaceAvatar(P(g, p), false, x) && !uniqueBlocked(g, p, x) && summonAllowed(g, p, x, 'effect');
const MERCY = 'เมตตาระยะสั้น';

Object.assign(FX, {
  // BT13-001
  'พระอิศวร ฤๅษีขี้งอน': { keep: 4, jutsu: (g, c) => cut(g, c, 2), onPowerZero: kailasKill },
  // BT13-002: once per turn, an opposing Avatar destroyed (any way) while its POWER is 0 flips their top LIFE.
  'พระอิศวร เอาตาย': {
    keep: 5, jutsu: (g, c) => cut(g, c, 2),
    onAnyDestroyed: (g, self, gone, info) => {
      if (!onField(g, self) || info.zone !== 'avatars' || info.ctrl === self.ctrl || info.power !== 0 || !landOn(g, KAILAS)) return;
      const pl = P(g, self.ctrl), key = 'aotai:' + self.uid;
      if (onceUsed(g, pl, key)) return;
      markOnce(g, pl, key);
      log(g, `${self.def.name}: ${gone.def.name} was destroyed at POWER 0, a LIFE card is flipped`);
      flipLifeCard(g, opp(self.ctrl));
    },
  },
  // BT13-003
  'พระอิศวร นักรัก': {
    keep: 4, onPowerZero: kailasKill,
    fieldActs: (g, p, c) => [act('พระอิศวร นักรัก: an opposing Avatar POWER -1', (g2) => inMain(g2, p) && onField(g2, c) && !onceUsed(g2, P(g2, p), 'nakrak:' + c.uid) && P(g2, opp(p)).avatars.length > 0,
      (g2) => { markOnce(g2, P(g2, p), 'nakrak:' + c.uid); cut(g2, c, 1); })],
  },
  // BT13-004
  'วิรุฬหก ผู้ศรัทธา': {
    keep: 3.5,
    jutsu: (g, c) => scoutDeck(g, c.ctrl, 5, (top) => {
      const t = pick1(top.filter((x) => isLand(x) && nameHas(x, KAILAS)), (x) => keepValue(g, x), `${c.def.name}: take a "${KAILAS}" Land`);
      if (t && addToHand(g, t, c.ctrl, { from: 'deck' })) top.splice(top.indexOf(t), 1);
    }, 'shuffle', c.def.name),
  },
  // BT13-005
  'อุมาเทวี พระแม่ประทานพร': {
    keep: 6,
    jutsu: (g, c) => {
      const p = c.ctrl, gods = P(g, p).hand.filter((x) => symIs(x, 'เทพ'));
      const k = gods.length ? chooseMode(g, c, ['จั่วการ์ด 2 ใบ · draw 2', 'แสดงการ์ด {เทพ} 1 ใบ แล้วจั่ว 3 · reveal a {เทพ} card, draw 3'], 1) : 0;
      if (k === 0) { draw(g, p, 2); return; }
      const x = pick1(gods, (y) => -keepValue(g, y), `${c.def.name}: reveal a {เทพ} card from hand`);
      if (!x) return;
      log(g, `P${p} reveals ${x.def.name}`);
      showCards(g, opp(p), [x], `${c.def.name}: revealed card`);
      draw(g, p, 3);
    },
  },
  // BT13-006
  'นายสิน ทะลวงวงล้อม': {
    keep: 5, tieWin: true, noSteal: true,
    onAttack: (g, c) => {
      const p = c.ctrl, pl = P(g, p), key = 'naisin:' + c.uid;
      if (g.active !== p || onceUsed(g, pl, key) || !hasCamp(g, p) || !canPayCamp(g, p)) return;
      if (!mayDo(g, c, chid(g, p) ? 'wake up' : 'discard 1 card: wake up', true)) return;
      markOnce(g, pl, key);
      if (payCamp(g, p, `${c.def.name}: discard 1`)) { c.asleep = false; log(g, `${c.def.name} wakes up`); }
    },
  },
  // BT13-007
  'นายทองดี ดาบหัก': {
    keep: 4,
    battle: (g, c, other) => {
      const p = c.ctrl, pl = P(g, p), key = 'thongdee:' + c.uid;
      if (onceUsed(g, pl, key) || !canPayCamp(g, p)) return;
      const a = power(g, c), b = power(g, other), helps = a <= b && a + 2 >= b;
      if (!pl.avatars.includes(c)) { if (helps) addPower(g, c, 2, 'turn', c); return; } // the bot's estimate on a copy of the card
      withSource(c, () => {
        if (!mayDo(g, c, chid(g, p) ? 'POWER +2 until end of turn' : 'discard 1 card: POWER +2 until end of turn', helps)) return;
        markOnce(g, pl, key);
        if (payCamp(g, p, `${c.def.name}: discard 1`)) addPower(g, c, 2, 'turn', c);
      });
    },
    endPhase: (g, c) => { if (c.asleep && hasCamp(g, c.ctrl)) { c.asleep = false; log(g, `${c.def.name} wakes up (End Phase)`); } },
  },
  // BT13-008
  [KHANOMTOM]: {
    keep: 2,
    noTarget: (g, self, t, by) => isCamp(t) && t.ctrl === self.ctrl && by.ctrl !== self.ctrl && onField(g, self) && P(g, self.ctrl).mz.includes(t),
    onDiscard: (g, self, cards, by, src) => {
      const p = self.owner;
      if (!cards.includes(self) || !P(g, p).hell.includes(self) || !campText(src) || !canPlaceAvatar(P(g, p), false, self)) return;
      summon(g, p, self, 'own');
    },
  },
  // BT13-009
  'อีแตง มีดบิน': {
    keep: 3,
    onAttack: (g, c, t) => {
      if (!t || !isA(t) || !t.mods.length) return;
      for (const m of t.mods) if (m.def.type === 'Magic' && m.def.subtype === 'Modification') { m.f.modOff = 1; log(g, `${c.def.name}: ${m.def.name} loses its abilities this turn`); }
      if (hasCamp(g, c.ctrl)) addPower(g, c, 3, 'turn', c);
    },
  },
  // BT13-010: "POWER +1 2 ครั้ง" = two separate gains (แม่กบ Plus One counts them)
  'Space กบ': {
    keep: 3.5, tieWin: true,
    jutsu: (g, c) => {
      const t = best(P(g, c.ctrl).avatars.filter((a) => symIs(a, 'สัตว์')), (a) => (a.asleep ? 0 : 3) + (a.def.name === 'แม่กบ Plus One' && !a.f.plusImm ? 3 : 0) + power(g, a));
      if (t) for (let i = 0; i < 2; i++) addPower(g, t, 1, 'perm', c);
    },
  },
  // BT13-011: + POWER gains in our turns are counted while it stays on the field; the 3rd one gives the immunity for good.
  'แม่กบ Plus One': {
    keep: 4,
    endPhase: (g, c) => withSource(c, () => addPower(g, c, 1, 'perm', c)),
    onPowerUp: (g, c, n) => {
      if (g.active !== c.ctrl || c.f.plusImm) return;
      c.f.plusN = (c.f.plusN || 0) + n;
      if (c.f.plusN >= 3) { c.f.plusImm = 1; log(g, `${c.def.name}: 3rd + POWER, unaffected by the opponent's Magic Cards`); }
    },
    magicImmune: (g, c) => !!c.f.plusImm,
    getActive: (g: Game, c: Card) => (c.f.plusImm ? 'ไม่รับผล Magic Card ของฝ่ายตรงข้าม' : c.f.plusN ? `+ POWER ${c.f.plusN}/3` : false),
  },
  // BT13-014
  'ลอบ ผู้ฝึกมังกรมือหนึ่ง': {
    keep: 1.5, battleField: true,
    usedAsCost: (g, p, c, s) => { if (isA(s) && symIs(s, 'มังกร')) addPower(g, s, 1, g.active === p ? g.turn + 1 : g.turn, c); },
    fieldActs: (g, p, c) => [act('ลอบ: เซ่นไหว้ this card, wake a {มังกร} Avatar', (g2) => g2.active === p && (g2.phase === 'Main' || g2.phase === 'Battle') && onField(g2, c)
      && P(g2, p).avatars.some((a) => a !== c && a.asleep && symIs(a, 'มังกร')),
    (g2) => {
      const t = pick1(P(g2, p).avatars.filter((a) => a !== c && a.asleep && symIs(a, 'มังกร')), (a) => power(g2, a), 'ลอบ: wake a {มังกร} Avatar');
      if (!destroy(g2, c, p, false, { cost: true })) return;
      if (t && onField(g2, t)) { t.asleep = false; log(g2, `${t.def.name} wakes up`); }
    })],
  },
  // BT13-022
  'ไกอา ปฐมเทพีแห่งผืนดิน': {
    keep: 5,
    jutsu: (g, c) => { search(g, c.ctrl, isLand, 'deck'); },
    landSafe: (g, self, l) => onField(g, self) && l.ctrl === self.ctrl,
    blockCast: (g, self, p, m) => p !== self.ctrl && isLand(m) && onField(g, self),
    aura: (g, s, t) => (gaiaOn(g, s, t) ? 1 : 0),
    grant: (g, s, t, kw) => kw === 'tieWin' && gaiaOn(g, s, t),
  },
  // BT13-026
  [NPILOT]: {
    keep: 4,
    handActs: (g, p, c) => [nWear(g, p, c)],
    fieldActs: (g, p, c) => (onField(g, c) ? [nWear(g, p, c)] : []),
    modPower: () => 1,
    onWearerAttack: (g, m, w) => { if (isIS(w)) pilotSleep(g, w); },
  },
  // BT13-027
  'G นักบิน I.S.': {
    keep: 1.5,
    costOnlyFor: isIS,
    usedAsCost: (g, p, c, s) => {
      if (!isIS(s) || !canWear(g, c, s) || !P(g, p).hell.includes(c)) return;
      if (mayDo(g, c, `be worn by ${s.def.name}`, true) && attach(g, c, s)) log(g, `${s.def.name} wears ${c.def.name}`);
    },
    onWearerAttack: (g, m, w) => pilotSleep(g, w),
  },
  // BT13-028 / 029 / 030
  'I.S. อีโอฟิล': { keep: 3.5, battle: vsSleeper(1, 0), leaveGuard: savePilot, refuseMod: onePilot },
  'I.S. บาโซฟิล': { keep: 3, battle: vsSleeper(0, -1), leaveGuard: savePilot, refuseMod: onePilot }, // user ruling 2026-12-24: the -1 is for the Avatar it fights (the card prints "this Avatar")
  'I.S. นิวโทรฟิล': { keep: 4, battle: vsSleeper(1, -1), staticPower: (g, c) => (pilotOf(c) ? 1 : 0), refuseMod: onePilot },
  // BT13-033 (the 'sewage:' mark is set by the "สิ่งปฏิกูล" cards that summon)
  'มูลไนท์ ฮีโร่สิ่งปฏิกูล': {
    keep: 3,
    jutsu: moonScout,
    onSummon: (g, c, how) => { if (how !== 'paid' && how !== 'jutsu' && P(g, c.ctrl).once['sewage:' + c.uid] === g.turn) moonScout(g, c); },
  },
  // BT13-067
  [MERCY]: {
    keep: 3,
    canCast: (g, p, c) => P(g, p).hand.some((x) => x !== c) && oppTargets(g, p, true).length > 0,
    preCost: (g, p, c) => {
      const d = pick1(P(g, p).hand.filter((x) => x !== c), (x) => -keepValue(g, x), `${MERCY}: discard 1`);
      if (d) discard(g, p, d);
      return !!d;
    },
    resolve: (g, p, c) => {
      if (!textCost(g, c, () => FX[MERCY].preCost!(g, p, c, 0))) return;
      const score = (a: Card) => value(g, a) + (power(g, a) > 0 && power(g, a) <= 2 ? 3 : 0);
      const first = pick1(oppTargets(g, p, true), score, `${MERCY}: an opposing Avatar POWER -2`);
      if (!first) return;
      const more = P(g, p).avatars.some((a) => nameHas(a, 'พระอิศวร')) ? pick1(oppTargets(g, p, true).filter((a) => a !== first), score, `${MERCY}: a 2nd Avatar POWER -2 (optional)`, true) : null;
      for (const t of more ? [first, more] : [first]) addPower(g, t, -2, 'turn', c);
    },
  },
  // BT13-072
  'Last Surprise': {
    keep: 3.5,
    react: {
      on: ['attack', 'endTurn'],
      can: (g, p, c, ev) => ev.actor !== p && surprise(g, p, c).length > 0,
      want: (g, p, c) => {
        const hs = surprise(g, p, c), good = hs.filter((x) => canCome(g, p, x) && x.def.cost >= 3);
        return good.length * 2 >= hs.length && good.some((x) => x.def.power >= 3);
      },
      resolve: (g, p, c) => {
        const hs = surprise(g, p, c);
        if (!hs.length) return;
        const x = hs[Math.floor(rand(g) * hs.length)];
        log(g, `Last Surprise: ${x.def.name} is chosen at random from P${p}'s hand`);
        for (const q of [p, opp(p)]) showCards(g, q, [x], 'Last Surprise: the randomly chosen card');
        if (canCome(g, p, x) && mayDo(g, x, 'summon it', true)) summon(g, p, x, 'effect');
      },
    },
  },
  // BT13-079
  'สมรภูมิด่านสุดท้าย': {
    keep: 3,
    canCast: (g, p) => !ownLand(g, p, 'สมรภูมิด่านสุดท้าย') && P(g, p).avatars.some(campText),
    landAttack: (g, l, a) => { if (isA(a) && campText(a)) addPower(g, a, 2, 'battle', l); },
  },
  // BT13-081: both players' hands ("ทุกใบบนมือ")
  'นีโอ เขาไกรลาส': {
    keep: 3,
    canCast: (g, p) => !ownLand(g, p, 'นีโอ เขาไกรลาส') && [...P(g, p).hand, ...P(g, p).avatars].some((x) => isA(x) && nameHas(x, 'พระอิศวร')),
    costMod: (g: Game, self: Card, t: Card) => (isLandOn(g, self) && isA(t) && nameHas(t, 'พระอิศวร') && g.p.some((q) => q.hand.includes(t)) ? -1 : 0),
  },
  // BT13-082: every "โอลิมปัส" Avatar, both sides
  [TEMPLE]: {
    keep: 3,
    canCast: (g, p) => !ownLand(g, p, TEMPLE) && P(g, p).avatars.filter(isOlym).length > P(g, opp(p)).avatars.filter(isOlym).length,
    landPower: (g, l, a) => (isOlym(a) ? 1 : 0),
  },
} as Record<string, Fx & Record<string, any>>);
