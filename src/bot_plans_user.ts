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
];
