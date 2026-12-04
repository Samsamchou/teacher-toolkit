// Illustrations and one-line explanations for the power cards of the 3D games (Bowling, Basketball, Soccer, Plink-oh!).
// Pictures live in public/cards/ (generated with Codex CLI; record in generated-images/power-cards-20261127/).
// Cards with the same meaning in both games share one picture.

/** card id → picture file. Bowling and Basketball look up their ids here; a game may override with its own key. */
export const CARD_ART={
  'double-points':'/cards/double-points.png',
  'swap-points':'/cards/swap-points.png',
  'hit-or-miss':'/cards/hit-or-miss.png',
  'no-shot':'/cards/no-shot.png',
  'lose-points':'/cards/lose-points.png',
  'steal':'/cards/steal.png',
  'slam-dunk':'/cards/slam-dunk.png',
  'bowling:extra-shot':'/cards/bowling-extra-shot.png',
  'basketball:extra-shot':'/cards/basketball-extra-shot.png',
  'soccer:win10':'/cards/soccer-win10.png',
  'soccer:win5':'/cards/soccer-win5.png',
  'soccer:miss':'/cards/soccer-miss.png',
  'soccer:lose5':'/cards/soccer-lose5.png',
  'soccer:lose10':'/cards/soccer-lose10.png',
  // Plink-oh! keeps its own illustrated cards (public/plinkoh/cards, same pictures as the 2D card picker).
  ...Object.fromEntries(['double-pegs','double-slot','bonus-10','second-chance','big-ball','safe-landing'].map(id=>[`plinkoh:${id}`,`/plinkoh/cards/${id}.svg`])),
};

/** Short English line under the card name, per game. Kept to a few words so it stays large on a projector. */
export const CARD_TEXT={
  bowling:{
    'hit-or-miss':'Half chance: all pins!',
    'extra-shot':'2 more rolls!',
    'no-shot':'Lose this roll.',
    'lose-points':'Lose 3 or 5 points.',
    'double-points':'Your score × 2!',
    'swap-points':'Trade scores!',
  },
  basketball:{
    'extra-shot':'2 more shots!',
    'double-points':'Your score × 2!',
    'swap-points':'Trade scores!',
    'slam-dunk':'Always in! +3',
    'steal':'Take 2 points!',
    'hit-or-miss':'Half chance: +4!',
  },
  soccer:{
    'win10':'Score: +10 points!',
    'win5':'Score: +5 points!',
    'miss':'The cat stops it!',
    'lose5':'Lose 5 points.',
    'lose10':'Lose 10 points.',
  },
  plinkoh:{
    'double-pegs':'Peg points × 2!',
    'double-slot':'Slot points × 2!',
    'bonus-10':'+10 bonus points!',
    'second-chance':'Two drops. Best wins!',
    'big-ball':'A bigger ball!',
    'safe-landing':'At least 20 points!',
  },
};

/** Picture for a card in one game, or null. */
export const cardArt=(game,id)=>CARD_ART[`${game}:${id}`]||CARD_ART[id]||null;

/** Adds {art, text} to a card's meta for one game. */
export const withCardArt=(game,id,meta)=>({...meta,art:cardArt(game,id),text:CARD_TEXT[game]?.[id]||''});
