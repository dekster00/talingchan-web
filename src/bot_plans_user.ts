// Plans the user wrote for a character deck (never generated; they replace the drafted plan of the same id in bot_plans.ts).
import type { Plan } from './bot_plans.ts';

export const USER_PLANS: Plan[] = [
  // user 2026-12-16 (Edit mode thread): Vanara guide for สุครีพ's deck (c01)
  {
    id: 'c01', style: 'mid',
    // the board it builds: หนุมาน + นิลพัท linked, then ศาสตราจารย์วานร (draws every turn) kept safe
    keys: ['หนุมาน วานรวายุ', 'นิลพัท วานรสีกาฬ', 'ศาสตราจารย์วานร'],
    protect: ['ศาสตราจารย์วานร'],
    // GEM: Avatars only, mostly วีรชนชีวภาพ / วานรถลกหนังฝังกระดูก, else ลุงไนท์ (works from Hell) or ซีซ่าสลัด;
    // never Magic (kept to disrupt the opponent), never เพนกวิ้น ฮัท (kept in hand against the killing hit)
    payFirst: ['วีรชนชีวภาพ', 'วานรถลกหนังฝังกระดูก'],
    paySecond: ['ลุงไนท์ ราชาวานร', 'วานร ซีซ่าสลัด'],
    noPay: ['เพนกวิ้น ฮัท'],
    noMagicPay: true,
    // เมตตาระยะยาว (Only #1) only against a board of 3+ Avatars
    holdUntilOppAvatars: { 'เมตตาระยะยาว': 3 },
  },
];
