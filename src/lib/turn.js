// "You're up!": when this phone (or its team) has to pick or draw, say what to do.
// Returns a short text, or null when it isn't this phone's turn.
export function myTurn(s, id, myUnit) {
  if (!s || !myUnit) return null;
  const team = s.teamMode;
  switch (s.phase) {
    case 'board': return s.turn === myUnit ? (team ? 'Your team picks a question' : 'Pick a question') : null;
    case 'mchoose': return s.mix?.chooser === myUnit ? (team ? 'Your team picks the next game' : 'Pick the next game') : null;
    case 'sdchoose': return s.sd?.chooser === myUnit ? (team ? 'Your team picks the category' : 'Pick the category') : null;
    case 'dchoose': return s.doodle?.drawer === id ? "You're drawing! Pick a word" : null;
    case 'echoose': return s.emoji?.drawer === id ? "You're up! Pick a phrase to clue" : null;
    case 'auplay': return s.auc?.bidder === myUnit ? (team ? 'Your team is up! Name them fast' : 'Name them fast!') : null;
    default: return null;
  }
}
