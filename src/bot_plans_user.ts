// Plans the user wrote for a character deck (never generated; they replace the drafted plan of the same id in bot_plans.ts).
import type { Plan } from './bot_plans.ts';

export const USER_PLANS: Plan[] = [
  // user 2026-12-16: Vanara guide for สุครีพ's deck (c01)
  {
    id: 'c01', style: 'mid',
    // the board it builds: หนุมาน + นิลพัท linked, then ศาสตราจารย์วานร (draws every turn) kept safe
    keys: ['หนุมาน วานรวายุ', 'นิลพัท วานรสีกาฬ', 'ศาสตราจารย์วานร'],
    protect: ['ศาสตราจารย์วานร'],
    // วีรชนชีวภาพ / วานรถลกหนังฝังกระดูก are never played: they pay GEM for the other Avatars.
    // ลุงไนท์ and ซีซ่าสลัด are played normally. Never paid: Magic (kept to disrupt) and เพนกวิ้น ฮัท (kept in hand).
    // มนุษย์ดัดแปลง summons ศาสตราจารย์วานร; with no ศาสตราจารย์วานร to call, it may pay GEM (last).
    payFirst: ['วีรชนชีวภาพ', 'วานรถลกหนังฝังกระดูก'],
    noSummon: ['วีรชนชีวภาพ', 'วานรถลกหนังฝังกระดูก'],
    noPay: ['เพนกวิ้น ฮัท'],
    noMagicPay: true,
    payLast: ['มนุษย์ดัดแปลง'],
    // เมตตาระยะยาว (Only #1) only against a board of 3+ Avatars
    holdUntilOppAvatars: { 'เมตตาระยะยาว': 3 },
  },
  // user 2026-12-16: ง่อก๊ก guide for ซุนกวน's deck (c43)
  {
    id: 'c43', style: 'mid',
    // perfect board: 1 เรือรบโบราณฉวน, 2 กำเหลง standing guard, ซุนกวน and ลกซุน; จิวยี่ fetches the ship
    keys: ['เรือรบโบราณฉวน', 'กำเหลง ขุนพลโจรสลัดแห่งง่อก๊ก', 'ซุนกวน ผู้นำพยัคฆ์แห่งง่อก๊ก', 'ลกซุน ขุนพลวัยเยาว์แห่งง่อก๊ก', 'จิวยี่ กุนซือสำอางแห่งง่อก๊ก'],
    protect: ['กำเหลง ขุนพลโจรสลัดแห่งง่อก๊ก', 'ซุนกวน ผู้นำพยัคฆ์แห่งง่อก๊ก'],
    // กำเหลง stands guard (no attacks) so the ship is not destroyed
    stayHome: ['กำเหลง ขุนพลโจรสลัดแห่งง่อก๊ก'],
    // never pay or throw away จิวท่าย and ซุนกวน; pay ความกล้าหาญ to summon ซุนกวน, so จิวท่าย stays in hand
    // to be discarded against a removal like อุบัติเหตุ!!!
    noPay: ['จิวท่าย ขุนพลคนเหล็กแห่งง่อก๊ก', 'ซุนกวน ผู้นำพยัคฆ์แห่งง่อก๊ก'],
    payFirst: ['ความกล้าหาญ'],
    keepOne: ['จิวท่าย ขุนพลคนเหล็กแห่งง่อก๊ก'],
    // user's recorded games 2026-12-27: the bot emptied its hand to 0-1 and had no React left for the big เปรต turn
    payLast: ['อย่าให้มีครั้งที่ 2', 'หมอมาแล้วววว', 'ชายจากอนาคต', 'อุบัติเหตุ!!!', 'เจ้ากล้าดียังไง', 'ไปเลยมอนตี้'],
    minHand: 2,
    // user 2026-12-27: "I always keep จิวท่าย in my hand" (it saves a ขุนพล from removal); never summon it, not even from the ship
    noSummon: ['จิวท่าย ขุนพลคนเหล็กแห่งง่อก๊ก'], effectNoSummon: ['จิวท่าย ขุนพลคนเหล็กแห่งง่อก๊ก'],
  },
  // user 2026-12-27: Demon Lord (จอมมาร ไอม์ อางส์ กูล + ลิลิธ) guide. Turn 1: send จอมมาร to มิติมืด, play สัญญาเลือด
  // (or กริมฟรีค) and pass; keep the hand until Hell has 4-5 different {นรก} names (ลิลิธ needs them). Always keep ลิลิธ +
  // ประตูนรก (ประตูนรก revives ลิลิธ). GEM: ปฎิรูป and ฟรีซเซอร์ first, then อูเบล / กริมฟรีค. จอมมาร comes back at 5
  // armies in มิติมืด (bot.ts) and sends the best card to Hell. สัญญาเลือด stops when the Deck is under 20 cards.
  // ลิลิธ banishes จอมมาร and armies first and takes สัญญาเลือด / ประตูนรก / ปฎิรูป (cards2.ts).
  {
    id: 'demon_user', style: 'control',
    keys: ['ลิลิธ ปีศาจสาวตนแรก', 'สัญญาเลือด', 'ประตูนรก', 'จอมมาร ไอม์ อางส์ กูล', 'กองทัพปีศาจ อูเบล'],
    protect: ['ลิลิธ ปีศาจสาวตนแรก', 'กองทัพปีศาจ อูเบล'],
    payFirst: ['นายนิรยบาล ปฎิรูป', 'กองทัพปีศาจ ฟรีซเซอร์'],
    paySecond: ['กองทัพปีศาจ อูเบล', 'กองทัพปีศาจ กริมฟรีค'],
    noPay: ['ลิลิธ ปีศาจสาวตนแรก', 'ประตูนรก'],
    payLast: ['สัญญาเลือด'],
    keepOne: ['ลิลิธ ปีศาจสาวตนแรก'],
    // user's 6 recorded games vs ก๊กแดง 2026-12-27 (5 wins): กริมฟรีค and อูเบล come down on turns 1-4 and attack the ship and
    // ขุนพล every turn; พญายม (its own summon act) by turn 4; ลิลิธ still waits
    slowUntilHellNames: 4, earlySummon: ['กองทัพปีศาจ กริมฟรีค', 'กองทัพปีศาจ อูเบล', 'หัวหน้านายนิรยบาล พญายม'],
    castMinDeck: { 'สัญญาเลือด': 20 },
  },
  // user 2026-12-27: เทพแดง (เมียพระอิศวร) guide. Cores: พระอิศวร ผู้เมตตา (Cost 10, paid 4+4+2 with วีลแชร์ / นางลักษมี /
  // ทำไมถึงเอาแต่ดูละครับ and พระอินทร์ / พระนารายณ์; it brings พระนารายณ์ ผู้คุ้มครอง and destroys the best card) and
  // เมียพระอิศวร (draw 3). พระอินทร์ ผู้ช่วยเหลือ finds them. Without them play slow: one พระนารายณ์ to clear, no spam,
  // take LIFE hits for cards, swing back when LIFE is nearly gone.
  {
    id: 'tep_red_user', style: 'control',
    keys: ['พระอิศวร ผู้เมตตา', 'เมียพระอิศวร', 'พระอินทร์ ผู้ช่วยเหลือ', 'พระนารายณ์ ผู้คุ้มครอง'],
    protect: ['พระอิศวร ผู้เมตตา', 'พระนารายณ์ ผู้คุ้มครอง'],
    payFirst: ['พระอิศวร วีลแชร์', 'นางลักษมี', 'ทำไมถึงเอาแต่ดูละครับ ?!'],
    paySecond: ['พระอินทร์ เทพขยัน', 'พระนารายณ์'],
    noPay: ['พระอิศวร ผู้เมตตา', 'เมียพระอิศวร'],
    noSummon: ['นางลักษมี', 'พระอิศวร วีลแชร์'],
    maxAvatars: 2,
  },
  // user 2026-12-27: ยักษ์ (ทศกัณฐ์) guide. Core พญายักษ์ ทศกัณฐ์ (summon it as often as possible; เลือกมันสำหรับพวก จน
  // fetches it); อาเมอร์ ทศกัณฐ์ is played (not paid), pulls a power-3 Avatar or ทศกัณฐ์; pay GEM with วีรชนชีวภาพ.
  // พิเภก recycles + draws; นางมณโฑ revives after a wipe; มณโฑ ราชินี sacrifices for a POWER 5 ยักษ์ (+2 = 7).
  // Aggro: fill the board, attack fast; ความกล้าหาญ / น้ำซุป for bigger Avatars; แอสการ์ด + นนทก นิ้วเพชร combo.
  {
    id: 'yak_user', style: 'aggro',
    keys: ['พญายักษ์ ทศกัณฐ์', 'อาเมอร์ ทศกัณท์', 'พิเภก', 'นางมณโฑ'],
    protect: ['พญายักษ์ ทศกัณฐ์'],
    payFirst: ['วีรชนชีวภาพ'], noSummon: ['วีรชนชีวภาพ'],
    noPay: ['พญายักษ์ ทศกัณฐ์', 'อาเมอร์ ทศกัณท์'],
    payLast: ['เลือกมันสำหรับพวก จน !!!'],
  },
  // user 2026-12-27: ไมเกรน guide. Summon หุ่นนักรบผู้กล้า ไมเกรน (finds a weapon) and equip the sword (อีโบล่า ซอร์ด) /
  // shield (ไบโพล่า ชิลด์); 1-2 big Avatars (8-11 POWER), not a wide board. Few Avatars: Magic may pay GEM, React Magic
  // kept. โพสโดรมไมเกรน is the 2nd wave. คริติคอล ไมเกรน comes once Hell has 3+ different ไมเกรน names.
  {
    id: 'migraine_user', style: 'mid',
    keys: ['หุ่นนักรบผู้กล้า ไมเกรน', 'ราชันย์หุ่นนักรบผู้กล้า : คริติคอล ไมเกรน', 'หุ่นนักรบผู้กล้า : โพสโดรมไมเกรน', 'อาวุธหุ่นนักรบผู้กล้า "อีโบล่า ซอร์ด"'],
    protect: ['หุ่นนักรบผู้กล้า ไมเกรน', 'ราชันย์หุ่นนักรบผู้กล้า : คริติคอล ไมเกรน'],
    payFirst: ['ยานเกราะผู้กล้า : ไดบาเรีย', 'ภาคีสะพานเหล็ก'], noSummon: ['ยานเกราะผู้กล้า : ไดบาเรีย'],
    noPay: ['หุ่นนักรบผู้กล้า ไมเกรน', 'อาวุธหุ่นนักรบผู้กล้า "อีโบล่า ซอร์ด"', 'อาวุธหุ่นนักรบผู้กล้า " ไบโพล่า ชิลด์ "'],
    payLast: ['อย่าให้มีครั้งที่ 2', 'ชายจากอนาคต', 'หมอมาแล้วววว', 'เจ้ากล้าดียังไง'],
    keepOne: ['หุ่นนักรบผู้กล้า : โพสโดรมไมเกรน'],
    summonWhenHellNames: { 'ราชันย์หุ่นนักรบผู้กล้า : คริติคอล ไมเกรน': ['ไมเกรน', 3] },
    maxAvatars: 2,
  },
  // user 2026-12-27: เซอร์นัท guide. Find เซอร์นัท ผู้นำ + เซอร์นัท ดาบแห่งแสงอรุณ (เลือกมันสำหรับพวก จน for ดาบแห่งแสงอรุณ),
  // pay with มีมมิ and put มีมมิ on เซอร์นัท from Hell (7 POWER). Stand these 2 on the board; attack only with 6-7 cards in
  // hand (5 with a React); wear ไอ้นัท - คนบ้าจั่ว or ขวานทอง to draw when attacking. Slow but always a full hand.
  {
    id: 'nut_user', style: 'control',
    keys: ['เซอร์นัท ผู้นำแห่งอัศวินตลิ่งชัน', 'เซอร์นัท ดาบแห่งแสงอรุณ', 'มีมมิ นักเรียนดีเด่น', 'ไอ้นัท - คนบ้าจั่ว'],
    protect: ['เซอร์นัท ผู้นำแห่งอัศวินตลิ่งชัน', 'เซอร์นัท ดาบแห่งแสงอรุณ'],
    payFirst: ['มีมมิ นักเรียนดีเด่น'], noSummon: ['มีมมิ นักเรียนดีเด่น'],
    noPay: ['เซอร์นัท ผู้นำแห่งอัศวินตลิ่งชัน', 'เซอร์นัท ดาบแห่งแสงอรุณ'],
    payLast: ['เลือกมันสำหรับพวก จน !!!', 'ขวานทอง'],
    attackMinHand: 6,
  },
  // user 2026-12-27: นินจา guide. Keys นินจาไร้นาม (free), ชิโยเมะ (swap in: opponent POWER down), ฟูมะ (swap in: +3, hits,
  // leaves at End Phase so it can't be attacked, comes back). GEM is paid only for the first ninja; ฟูมะ is never paid
  // (no effect, no escape). Swap ฮันโซ / ฟูมะ / ชิโยเมะ in and out for waves; ทรายดูด + ชิโยเมะ kills; 1-2-2 refills.
  {
    id: 'ninja_user', style: 'aggro',
    keys: ['นินจาไร้นาม', 'ชิโยเมะ นินจาสาว', 'ฟูมะ นินจาแห่งสายลม', 'ฮันโซ นินจาในตำนาน'],
    noSummon: ['ฟูมะ นินจาแห่งสายลม'],
    noPay: ['ฟูมะ นินจาแห่งสายลม', 'ชิโยเมะ นินจาสาว', 'นินจาไร้นาม', 'ฮันโซ นินจาในตำนาน'],
    payFirst: ['คนรวย'],
    paidOnlyWhenNoneOnField: { cards: ['ชิโยเมะ นินจาสาว', 'ฮันโซ นินจาในตำนาน', 'โกเอมอน นินจาจอมโจร'], tag: 'นินจา' },
  },
  // user 2026-12-27: อัศวินโต๊ะกลม guide. อาเธอร์ (only 2) sends เอกซ์คาลิเบอร์ + a sword to Hell and summons กาเวน
  // (โล่มนุษย์, 6 POWER), then เอกซ์คาลิเบอร์ goes on อาเธอร์ (7, hard to kill); then small knights. Without อาเธอร์ (Cost 7, no
  // เลือกจน): เบดิเวียร์ puts a knight (อาเธอร์ if in Hell) on top of the Deck, then ลานเซลอต / อวาลอน summon it (often กาเวน).
  // Sword to Hell first: อาลอนไดร์ท (+1).
  {
    id: 'knight_user', style: 'mid',
    keys: ['อาเธอร์ ราชาแห่งอัศวินโต๊ะกลม', 'กาเวน อัศวินโต๊ะกลมแห่งแสงอาทิตย์', 'เบดิเวียร์ อัศวินโต๊ะกลมแห่งความภักดี', 'ลานเซลอต อัศวินโต๊ะกลมแห่งการปฏิวัติ'],
    protect: ['อาเธอร์ ราชาแห่งอัศวินโต๊ะกลม', 'กาเวน อัศวินโต๊ะกลมแห่งแสงอาทิตย์'],
    payFirst: ['คนเช็ดโต๊ะอัศวินโต๊ะกลม', 'ทริสทัน อัศวินโต๊ะกลมแห่งความแม่นยำ'],
    noPay: ['อาเธอร์ ราชาแห่งอัศวินโต๊ะกลม', 'ดาบศักดิ์สิทธิ์ เอกซ์คาลิเบอร์', 'อาณาจักรแห่งเกียรติภูมิ อวาลอน'],
  },
  // user 2026-12-27: โคตรเด็กเปรต guide. Don't play early: let the opponent flip 2-3 of our LIFE (แมลงปอมีพิษ may come early to
  // clear). วันชัย flips our own LIFE; วันชัย and ปื้ด grow with face-up LIFE (up to 10). น้องนาว flips 2 more for a big turn,
  // เฮือกสุดท้าย draws 4. Weak to a sudden kill, so keep เพนกวิ้น ฮัท and นักรบ ฮอล in hand as the last walls. โรงบาล finds GEM.
  {
    id: 'pret_user', style: 'control',
    keys: ['วันชัยเปรตรุ่นพ่อ', 'ปื้ด เด็กเปรต', 'น้องนาว ชู้วันชัย', 'นักรบ ฮอล'],
    protect: ['วันชัยเปรตรุ่นพ่อ', 'ปื้ด เด็กเปรต'],
    payFirst: ['โอตะ รุ่นก่อตั้ง', 'แมวดำ สมาชิกลัทธิแห่หัว'],
    noPay: ['เพนกวิ้น ฮัท', 'นักรบ ฮอล', 'เฮือกสุดท้าย'],
    noSummon: ['นักรบ ฮอล'], keepOne: ['นักรบ ฮอล'],
    // user's recorded games 2026-12-27 (5 wins vs ก๊กแดง): turns 1-5 only Land / ความเจริญ / 1 cheap hitter (แมลงปอมีพิษ,
    // จ่ามะนาว); วันชัย waits for 2 face-up LIFE, then วันชัย + น้องนาว flip LIFE and เฮือกสุดท้าย chains in one big turn
    slowUntilMyLifeUp: 2, earlySummon: ['แมลงปอมีพิษ', 'จ่ามะนาวแขนเหล็ก'],
    alwaysField: ['วันชัย: flip our top LIFE', 'น้องนาว: flip up to 2 LIFE'],
  },
  // user 2026-12-27: มะม่วง guide. Summon ผู้คุมกฎ as fast as possible: it brings ต้นมะม่วง, then the Only #1 มาโกะ to the Magic Zone.
  // Fill the Magic Zone with มะม่วง (4-5 names), then มาโกะ comes out and keeps bringing มะม่วง: late-game, a thick board.
  // นักยุทธศาสตร์ revives ต้นมะม่วง; แมลงปอแจ็ค finds a Land; ไปคุยกับรากมะม่วง (sacrifice one of ours) kills a key card (vs ง่อก๊ก: the ship).
  {
    id: 'mango_user', style: 'mid',
    keys: ['ผู้คุมกฎแห่งภาคีมะม่วง', 'ต้นมะม่วง', 'มาโกะ มารดาแห่งภาคีมะม่วง', 'นักยุทธศาสตร์แห่งภาคีมะม่วง'],
    protect: ['ผู้คุมกฎแห่งภาคีมะม่วง'],
    payFirst: ['วีรชนชีวภาพ'], noSummon: ['วีรชนชีวภาพ'],
    noPay: ['ผู้คุมกฎแห่งภาคีมะม่วง', 'มาโกะ มารดาแห่งภาคีมะม่วง', 'ไปคุยกับรากมะม่วง'],
    payLast: ['เลือกมันสำหรับพวก จน !!!'],
  },
  // user 2026-12-27 (user knows this deck least): โพลีกอน guide. ลูเซีย puts โฮคุ on top of the Deck, โซน่า reveals it and
  // summons it free; the โฮคุ + โซน่า pair destroys the strongest opponent Avatar and all attacks must go to โฮคุ. โซน่า stays
  // back and taps to draw. Discard มามิ (Ecycle / บัมเบิ้ลแบงค์) to the Magic Zone: +1 to every 2-symbol Avatar.
  // ลาพิเน่ = GEM 3; ลบประวัติ empties the opponent's Hell plan.
  {
    id: 'polygon_user', style: 'mid',
    keys: ['ลูเซีย โพลีกอน', 'โซน่า โพลีกอน', 'โฮคุ โพลีกอน', 'มามิ สิ่งมีชีวิตปริศนาระดับถั่วๆ'],
    protect: ['โฮคุ โพลีกอน', 'โซน่า โพลีกอน'],
    payFirst: ['ลาพิเน่ โพลีกอน', 'นายนิรยบาล ปฎิรูป', 'โอตะ รุ่นก่อตั้ง'],
    noPay: ['ลูเซีย โพลีกอน', 'โฮคุ โพลีกอน', 'โซน่า โพลีกอน'],
    noSummon: ['มามิ สิ่งมีชีวิตปริศนาระดับถั่วๆ'],
    stayHome: ['โซน่า โพลีกอน'],
  },
];
