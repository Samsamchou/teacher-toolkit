// Student avatars (Kahoot-style): character × accessory × background = 6 × 6 × 4 = 144 combinations.
// The server stores only the code "c<1-6>-a<0-5>-b<0-3>" (see AVATAR_PATTERN in domain.mjs).
export const AVATAR_BASE = '/live-avatars/v1/';
export const AVATAR_CHARACTERS = [
  { id: 1, name: 'Bolt', label: '機器人' },
  { id: 2, name: 'Mango', label: '橘貓' },
  { id: 3, name: 'Pebble', label: '小恐龍' },
  { id: 4, name: 'Inky', label: '小章魚' },
  { id: 5, name: 'Sky', label: '小火龍' },
  { id: 6, name: 'Twinkle', label: '獨角獸' },
];
// ref: which anchor line the accessory hangs from; offset: % below that line;
// originY: 1 = the accessory's bottom sits there, 0.5 = its centre; scale: width as a share of the head.
export const AVATAR_ACCESSORIES = [
  { id: 0, label: '不戴' },
  { id: 1, label: '帽子', ref: 'top', offset: 11, originY: 1, scale: 0.92 },
  { id: 2, label: '派對帽', ref: 'top', offset: 6, originY: 1, scale: 0.5 },
  { id: 3, label: '皇冠', ref: 'top', offset: 5, originY: 1, scale: 0.62 },
  { id: 4, label: '光環', ref: 'top', offset: -1, originY: 1, scale: 0.62 },
  { id: 5, label: '星星髮夾', ref: 'top', offset: 6, originY: 1, scale: 0.32 },
];
export const AVATAR_BACKGROUNDS = [
  { id: 0, label: '黃', color: '#ffd54a' },
  { id: 1, label: '藍', color: '#7cc8ff' },
  { id: 2, label: '綠', color: '#8be0b5' },
  { id: 3, label: '紫', color: '#c9a7ff' },
];
// Per character, in % of the square image: top = top of the head, eyes = eye line, head = head width.
// Tuned with a side-by-side check sheet of every character × accessory.
export const AVATAR_ANCHORS = {
  1: { top: 25, eyes: 49, head: 58 },
  2: { top: 30, eyes: 52, head: 56 },
  3: { top: 29, eyes: 52, head: 52 },
  4: { top: 27, eyes: 49, head: 56 },
  5: { top: 31, eyes: 50, head: 48 },
  6: { top: 30, eyes: 54, head: 50 },
};
// CSS/canvas placement shared by the picker and the mini game.
export function accessoryBox(characterId, accessoryId) {
  const acc = AVATAR_ACCESSORIES[accessoryId], an = AVATAR_ANCHORS[characterId];
  if (!acc?.ref || !an) return null;
  return { y: an[acc.ref] + acc.offset, width: an.head * acc.scale, originY: acc.originY };
}
export const AVATAR_COMBINATIONS = AVATAR_CHARACTERS.length * AVATAR_ACCESSORIES.length * AVATAR_BACKGROUNDS.length;
const PATTERN = /^c([1-6])-a([0-5])-b([0-3])$/;
export function parseAvatar(code) {
  const m = PATTERN.exec(String(code || ''));
  return m ? { c: +m[1], a: +m[2], b: +m[3] } : null;
}
export const avatarCode = ({ c, a, b }) => `c${c}-a${a}-b${b}`;
export function randomAvatar(random = Math.random) {
  const pick = (n, from = 0) => from + Math.floor(random() * n);
  return avatarCode({ c: pick(6, 1), a: pick(6), b: pick(4) });
}
const STORE = 'lh-student-avatar';
export function storedAvatar() {
  try { const code = localStorage.getItem(STORE); if (parseAvatar(code)) return code; } catch {}
  const code = randomAvatar();
  rememberAvatar(code);
  return code;
}
export function rememberAvatar(code) {
  try { if (parseAvatar(code)) localStorage.setItem(STORE, code); } catch {}
}
export const avatarName = code => AVATAR_CHARACTERS[(parseAvatar(code)?.c || 1) - 1].name;
// "60129+60130" → "60129、60130"
export const groupMembersText = p => (p?.members?.length ? p.members : String(p?.studentId || '').split('+')).filter(Boolean).join('、');
