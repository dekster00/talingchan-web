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
    slowUntilHellNames: 4, earlySummon: ['กองทัพปีศาจ กริมฟรีค'],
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
];
