// Emotes: what players tap on their phone. On the big screen their own character acts it out
// (studio3d/emoter.js); a screen without 3D shows the emoji floating up instead.
// say: the caption on the button; secs: how long it lasts; face: how the character's face is painted.

export const EMOTES = {
  '😂': { say: 'Belly laugh', secs: 3.1, face: 'laugh' },
  '😱': { say: 'Eyes pop', secs: 2.9, face: 'wow' },
  '😍': { say: 'In love', secs: 3.1, face: 'love' },
  '😭': { say: 'Waterworks', secs: 3.6, face: 'bawl' },
  '😡': { say: 'Lose it', secs: 3.0, face: 'rage' },
  '🤯': { say: 'Mind blown', secs: 3.7, face: 'shock' },
  '👏': { say: 'Slap clap', secs: 2.6, face: 'squish' },
  '💀': { say: "I'm dead", secs: 3.5, face: 'dead' }
};

/** Emotes the games give away themselves: not on the phones. */
export const STAGE_EMOTES = {
  '🤥': { secs: 3.4, face: 'shock' }, // caught lying (Fake Out)
  '🕵️': { secs: 4, face: 'happy' }, // the spy (Odd One Out)
  '🌶️': { secs: 3.8, face: 'shock' } // the hottest take (Hot Take)
};
