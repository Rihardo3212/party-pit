// Game modes: names, descriptions and lengths, used by the lobby and the How to play page.

export const MODES = {
  board: {
    id: 'board',
    group: 'trivia',
    steps: [
      { icon: '🎯', label: 'Pick a tile' },
      { icon: '🔔', label: 'Buzz first' },
      { icon: '✅', label: 'Answer right', tag: '+points' },
      { icon: '⚡', label: 'Bet it all in the final' }
    ],
    name: 'Brain Board',
    icon: '🧠',
    color: '#ff3b4f',
    tagline: 'Pick a tile, buzz first, answer fast.',
    how: [
      'The player (or team) in control picks a category and points.',
      'Buzz first when the buzzer lights up, then answer.',
      'Right = win the points and pick next. Wrong = lose them. If nobody gets it, last place picks.',
      'Ends with a final round: bet your points on one last question.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '4 × 4 board + final · ~15 min', cats: 4, rows: 4 },
      full: { label: 'Full', detail: '6 × 5 board + final · ~30 min', cats: 6, rows: 5 },
      tiny: { label: 'Tiny', detail: 'test board', cats: 2, rows: 1, hidden: true },
      mix: { label: 'Mix', detail: 'mix', cats: 2, rows: 2, noFinal: true, hidden: true }
    }
  },
  wedge: {
    id: 'wedge',
    group: 'trivia',
    steps: [
      { icon: '🎡', label: 'The wheel spins' },
      { icon: '📱', label: 'Everyone answers' },
      { icon: '🥧', label: 'Best answer grabs the wedge' },
      { icon: '🏆', label: 'Fill your pie first' }
    ],
    name: 'Wedge Rush',
    icon: '🥧',
    color: '#2f8cff',
    tagline: 'Spin, answer at once, grab the wedges.',
    how: [
      'The wheel spins and lands on a category.',
      'Everyone answers on their phone at the same time.',
      'The best answer from someone still missing that wedge wins it.',
      'Fill your pie first to win. Some rounds are "closest number wins".',
      '2+ wedges behind? 🆘 Comeback: your right answer wins the wedge, even if you were slower.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: 'First to 4 wedges · ~10 min', need: 4 },
      full: { label: 'Full', detail: 'Collect all 6 wedges · ~20 min', need: 6 },
      tiny: { label: 'Tiny', detail: 'test', need: 1, hidden: true },
      mix: { label: 'Mix', detail: 'mix', need: 99, max: 3, hidden: true }
    }
  },
  fakeout: {
    id: 'fakeout',
    group: 'trivia',
    steps: [
      { icon: '🤔', label: 'A weird true fact' },
      { icon: '🤥', label: 'Write a fake answer' },
      { icon: '🕵️', label: 'Spot the truth', tag: '+1000' },
      { icon: '😈', label: 'Fool your friends', tag: '+500 each' }
    ],
    name: 'Fake Out',
    icon: '🤥',
    color: '#a855f7',
    tagline: 'Write a believable lie. Find the truth.',
    how: [
      'A weird but true fact appears with a blank.',
      'Everyone secretly writes a fake answer that sounds real.',
      'Then everyone tries to pick the real answer.',
      '+1000 for finding the truth, +500 for every player you fool.'
    ],
    min: 2,
    lengths: {
      quick: { label: 'Quick', detail: '6 facts · ~12 min', rounds: 6 },
      full: { label: 'Full', detail: '10 facts · ~22 min', rounds: 10 },
      mix: { label: 'Mix', detail: 'mix', rounds: 2, hidden: true },
      tiny: { label: 'Tiny', detail: 'test', rounds: 1, hidden: true }
    }
  },
  doodle: {
    id: 'doodle',
    group: 'drawing',
    steps: [
      { icon: '🤫', label: 'Pick a secret word' },
      { icon: '✏️', label: 'Draw it live' },
      { icon: '⌨️', label: 'Everyone guesses' },
      { icon: '⚡', label: 'Faster = more points' }
    ],
    name: 'Doodle Dash',
    icon: '✏️',
    color: '#22c55e',
    tagline: 'One draws, everyone else guesses.',
    how: [
      'The artist picks one of three secret words.',
      'They draw it on their phone; it appears live on the big screen.',
      'Everyone else types guesses. Faster = more points.',
      'The artist scores for every correct guess. Hard words pay double.'
    ],
    min: 2,
    lengths: {
      quick: { label: 'Quick', detail: 'Everyone draws once · ~8 min', perPlayer: 1, minRounds: 3, maxRounds: 6 },
      full: { label: 'Full', detail: 'Everyone draws twice · ~16 min', perPlayer: 2, minRounds: 6, maxRounds: 12 },
      tiny: { label: 'Tiny', detail: 'test', perPlayer: 1, minRounds: 1, maxRounds: 1, hidden: true }
    }
  },
  pindrop: {
    id: 'pindrop',
    group: 'trivia',
    steps: [
      { icon: '🗺️', label: 'Pin where the photo was taken' },
      { icon: '⏩', label: 'Lock in fast to rush the others' },
      { icon: '📏', label: 'Closer = more points', tag: 'up to 1000' },
      { icon: '🎯', label: 'Last photo counts double' }
    ],
    name: 'Pin Drop',
    icon: '📍',
    color: '#ff8a1f',
    tagline: 'Where in the world is this? Drop a pin.',
    how: [
      'A photo of a place appears on the big screen.',
      'Zoom the map on your phone and drop a pin where you think it is.',
      'Every pin that locks in cuts the clock for everyone else. Put on the pressure!',
      'The closer your pin, the more points (up to 1000). If nobody has pinned by halfway, a hint shows the region.',
      'In teams, everyone pins and the closest pin counts. The last photo is worth double.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '6 photos · ~10 min', mix: [2, 3, 1] },
      full: { label: 'Full', detail: '12 photos · ~20 min', mix: [4, 5, 3] },
      tiny: { label: 'Tiny', detail: 'test', mix: [1, 0, 0], hidden: true },
      mix: { label: 'Mix', detail: 'mix', mix: [1, 1, 0], hidden: true }
    }
  },
  closest: {
    id: 'closest',
    group: 'trivia',
    steps: [
      { icon: '🔢', label: 'A number question' },
      { icon: '📱', label: 'Everyone types a guess' },
      { icon: '🎯', label: 'Closer = more points', tag: 'up to 1000' },
      { icon: '🎲', label: 'Double or nothing?', tag: 'risky' }
    ],
    name: 'Closest Call',
    icon: '🎯',
    color: '#06b6d4',
    tagline: 'Guess the number. Closest wins.',
    how: [
      'A question with a number for an answer appears: a year, a height, a count…',
      'Everyone types their best guess on their phone.',
      'The closer your guess, the more points (up to 1000). Spot on = bonus stamp!',
      'Feeling sure? Turn on 🎲 Double or nothing: 500+ points are doubled, less scores 0.',
      'In teams, everyone guesses and the best guess counts. The last question is worth double.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '8 questions · ~8 min', rounds: 8 },
      full: { label: 'Full', detail: '14 questions · ~15 min', rounds: 14 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 3, hidden: true }
    }
  },
  timeline: {
    id: 'timeline',
    group: 'trivia',
    steps: [
      { icon: '🃏', label: 'Four events appear' },
      { icon: '👆', label: 'Tap them oldest to newest' },
      { icon: '✅', label: 'Right spot', tag: '+250 each' },
      { icon: '🏆', label: 'All right + fast', tag: 'bonus' }
    ],
    name: 'Timeline',
    icon: '📅',
    color: '#eab308',
    tagline: 'Put history in order. Oldest first!',
    how: [
      'Four events appear: inventions, movies, games, history…',
      'On your phone, tap them in order from oldest to newest.',
      '+250 for every card in the right spot, plus a bonus for a perfect order (more if you are fast).',
      'Later rounds have five cards. In teams, everyone sorts and the best order counts.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '8 rounds · ~8 min', rounds: 8 },
      full: { label: 'Full', detail: '12 rounds · ~14 min', rounds: 12 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 2, hidden: true }
    }
  },
  sketch: {
    id: 'sketch',
    group: 'drawing',
    steps: [
      { icon: '👀', label: 'Look for 3 seconds' },
      { icon: '🙈', label: 'It disappears' },
      { icon: '✏️', label: 'Draw it from memory' },
      { icon: '🎯', label: 'Closer match = more points', tag: 'up to 1000' }
    ],
    name: 'Memory Sketch',
    icon: '🧠',
    color: '#ec4899',
    tagline: 'Look, remember, redraw.',
    how: [
      'A drawing appears on the big screen for just 3 seconds.',
      'Then it disappears. Redraw it on your phone from memory.',
      'The game compares your drawing to the original: right shapes in the right places = up to 1000 points.',
      'It gets harder each round. In teams, the best drawing counts.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '5 drawings · ~5 min', rounds: 5 },
      full: { label: 'Full', detail: '8 drawings · ~8 min', rounds: 8 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 2, hidden: true }
    }
  },
  reflex: {
    id: 'reflex',
    group: 'action',
    steps: [
      { icon: '🟢', label: 'Tap on green' },
      { icon: '👊', label: 'Button mash' },
      { icon: '⏱️', label: 'Stop at 5.00' },
      { icon: '📳', label: 'Shake it!' }
    ],
    name: 'Reflex Rumble',
    icon: '⚡',
    color: '#f97316',
    tagline: 'Fast fingers win. No brains needed.',
    how: [
      'Quick mini-games on your phone: tap on green, button mash, stop the clock at 5.00, shake it!',
      'The big screen shows which game is next. Get ready, then go!',
      'Fastest or best wins 1000, then 700, 500… Tapping too early on green = out.',
      'Your phone does the timing, so slow wifi is no excuse. In teams, the best player counts.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '8 games · ~4 min', rounds: 8 },
      full: { label: 'Full', detail: '15 games · ~8 min', rounds: 15 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 4, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 3, hidden: true }
    }
  },
  oddone: {
    id: 'oddone',
    group: 'social',
    steps: [
      { icon: '🤫', label: 'Everyone gets a secret word' },
      { icon: '🕵️', label: 'Except the spy!' },
      { icon: '💬', label: 'Type a one-word clue' },
      { icon: '🗳️', label: 'Vote out the spy', tag: '+500' }
    ],
    name: 'Odd One Out',
    icon: '🕵️',
    color: '#8b5cf6',
    tagline: 'One of you is the spy. Who?',
    how: [
      'Everyone sees the same secret word, except the spy, who only sees the category.',
      'Everyone types a one-word clue. Not too obvious, or the spy learns the word!',
      'Vote for who you think the spy is. Catch them and everyone else gets +500.',
      'The spy gets +1000 for escaping, or +500 for guessing the word after being caught. 7+ players = 2 spies.'
    ],
    min: 3,
    lengths: {
      quick: { label: 'Quick', detail: '4 rounds · ~8 min', rounds: 4 },
      full: { label: 'Full', detail: '7 rounds · ~14 min', rounds: 7 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 1, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 1, hidden: true }
    }
  },
  scribble: {
    id: 'scribble',
    group: 'drawing',
    steps: [
      { icon: '✍️', label: 'Write a silly prompt' },
      { icon: '🎨', label: 'Next player draws it' },
      { icon: '🤔', label: 'Next one guesses what it is' },
      { icon: '⭐', label: 'Vote for the best step', tag: '+300' }
    ],
    name: 'Scribble Chain',
    icon: '🔗',
    color: '#a855f7',
    tagline: 'Draw it, guess it, pass it on.',
    how: [
      'Everyone writes a silly prompt, like "A cat driving a bus".',
      'Your prompt goes to the next player, who draws it. The next one sees only the drawing and writes what it is.',
      'Draw, guess, draw, guess… until the chain is done. Then watch each chain on the big screen!',
      'Vote for your favorite step in each chain: +300 per vote. In teams, your points go to your team.'
    ],
    min: 3,
    lengths: {
      quick: { label: 'Quick', detail: '3 steps · ~7 min', rounds: 1, steps: 3 },
      full: { label: 'Full', detail: '5 steps · ~12 min', rounds: 1, steps: 5 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 1, steps: 3, hidden: true }
    }
  },
  whowrote: {
    id: 'whowrote',
    group: 'social',
    steps: [
      { icon: '💬', label: 'Answer a fun prompt' },
      { icon: '🙈', label: 'Answers shown, no names' },
      { icon: '🎯', label: 'Guess who wrote it', tag: '+500' },
      { icon: '😈', label: 'Fool your friends', tag: '+250 each' }
    ],
    name: 'Who Wrote That?',
    icon: '📝',
    color: '#14b8a6',
    tagline: 'How well do you know your friends?',
    how: [
      'A fun prompt appears, like "The worst gift you ever got". Everyone writes an answer.',
      'The answers show up one by one, with no names.',
      'Tap who you think wrote it: +500 if you are right.',
      'The writer gets +250 for every friend they fool. In teams, your points go to your team.'
    ],
    min: 3,
    lengths: {
      quick: { label: 'Quick', detail: '4 prompts · ~10 min', rounds: 4 },
      full: { label: 'Full', detail: '7 prompts · ~18 min', rounds: 7 },
      mix: { label: 'Mix', detail: 'mix', rounds: 2, hidden: true },
      tiny: { label: 'Tiny', detail: 'test', rounds: 1, hidden: true }
    }
  },
  peek: {
    id: 'peek',
    group: 'trivia',
    steps: [
      { icon: '🔍', label: 'A zoomed-in, blurry photo' },
      { icon: '🖼️', label: 'It slowly zooms out' },
      { icon: '🔔', label: 'Buzz when you know it' },
      { icon: '⚡', label: 'Earlier = more points', tag: 'up to 1000' }
    ],
    name: 'Pixel Peek',
    icon: '🔍',
    color: '#0ea5e9',
    tagline: 'What is it? Buzz before it gets easy.',
    how: [
      'A photo of a famous place appears, zoomed in and blocky. It slowly zooms out and gets sharper.',
      'Buzz on your phone as soon as you think you know it, then pick from 4 answers.',
      'Right: up to 1000 points, fewer the longer you wait. Wrong: you are locked out for that photo.',
      'In teams, anyone can buzz, but a wrong answer locks out the whole team.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '8 photos · ~6 min', rounds: 8 },
      full: { label: 'Full', detail: '14 photos · ~10 min', rounds: 14 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 3, hidden: true }
    }
  },
  hum: {
    id: 'hum',
    group: 'trivia',
    steps: [
      { icon: '🎶', label: 'A famous tune plays' },
      { icon: '🔔', label: 'Buzz when you know it' },
      { icon: '🅰️', label: 'Pick the name' },
      { icon: '⏩', label: 'Later tunes play faster!', tag: 'up to 1000' }
    ],
    name: 'Hum Hunt',
    icon: '🎶',
    color: '#10b981',
    tagline: 'Name that tune!',
    how: [
      'The big screen plays the start of a famous tune: classical hits, kids songs, holiday songs.',
      'Buzz on your phone as soon as you know it, then pick its name from 4 options.',
      'Right: up to 1000 points, fewer the longer you wait. Wrong: you are locked out for that tune.',
      'Later tunes play faster and on sillier instruments. In teams, a wrong answer locks out the whole team.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '8 tunes · ~6 min', rounds: 8 },
      full: { label: 'Full', detail: '14 tunes · ~10 min', rounds: 14 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 3, hidden: true }
    }
  },
  hottake: {
    id: 'hottake',
    group: 'social',
    steps: [
      { icon: '💬', label: 'A hot take appears' },
      { icon: '🌡️', label: 'Rate it 0 to 10' },
      { icon: '🎯', label: "Guess the group's average", tag: 'up to 1000' },
      { icon: '🌶️', label: 'Hottest take bonus', tag: '+300' }
    ],
    name: 'Hot Take',
    icon: '🌶️',
    color: '#e0213a',
    tagline: 'Do you know what your friends think?',
    how: [
      'A statement appears, like "Pineapple belongs on pizza".',
      'On your phone, secretly rate how much you agree, from 0 to 10.',
      "Then guess the group's average. The closer you are, the more points (up to 1000).",
      'The rating furthest from the average gets the "hottest take" bonus: +300. In teams, your points go to your team.'
    ],
    min: 3,
    lengths: {
      quick: { label: 'Quick', detail: '6 takes · ~7 min', rounds: 6 },
      full: { label: 'Full', detail: '10 takes · ~12 min', rounds: 10 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 2, hidden: true }
    }
  },
  blackjack: {
    id: 'blackjack',
    group: 'action',
    steps: [
      { icon: '🪙', label: 'Start with 1000 chips & bet' },
      { icon: '🃏', label: 'Hit, stand or double' },
      { icon: '🤖', label: 'Beat Ace, the robot dealer', tag: '+bet' },
      { icon: '🂡', label: 'Blackjack!', tag: '+2× bet' }
    ],
    name: 'Blackjack',
    icon: '🃏',
    color: '#15803d',
    tagline: 'Get close to 21. Beat the robot.',
    how: [
      'Everyone starts with 1000 chips and plays their own hand against Ace, the robot dealer.',
      'Bet 100, 200 or 300 on your phone. Then tap Hit for another card, Stand to stop, or Double for one last card at 2× bet.',
      'Beat Ace to win +bet (Blackjack = +2× bet). Lose or bust = −bet (never below 0). Tie = keep your chips.',
      'In teams, the best hand counts for the team.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '5 hands · ~5 min', rounds: 5 },
      full: { label: 'Full', detail: '8 hands · ~8 min', rounds: 8 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 1, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 2, hidden: true }
    }
  },
  mix: {
    id: 'mix',
    group: 'mix',
    steps: [
      { icon: '🎰', label: 'A mini game starts' },
      { icon: '⚡', label: 'Play a short round' },
      { icon: '🏆', label: 'Win it', tag: '+500' },
      { icon: '🫵', label: 'Last place picks the next one' }
    ],
    name: 'Party Mix',
    icon: '🎉',
    color: '#ff4fa3',
    tagline: 'A bit of every game, back to back.',
    how: [
      'A chain of mini games: short rounds of all the other games, trivia, drawing, bluffing and more.',
      'You never play the same one twice in a row.',
      '1st place in a mini game gets +500, 2nd +300, 3rd +200, 4th +100.',
      'Whoever is in last place picks the next game out of three. Most points after the last game wins!'
    ],
    min: 1,
    lengths: {
      quick: { label: '4', detail: '4 games · ~20 min', rounds: 4 },
      full: { label: '6', detail: '6 games · ~30 min', rounds: 6 },
      long: { label: '8', detail: '8 games · ~40 min', rounds: 8 },
      epic: { label: '10', detail: '10 games · ~50 min', rounds: 10 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true }
    }
  },
  jokes: {
    id: 'jokes',
    group: 'social',
    needsPack: true,
    steps: [
      { icon: '✍️', label: 'Everyone writes questions in the lobby' },
      { icon: '🔔', label: 'Buzz in on the big screen' },
      { icon: '🎯', label: 'Pick the right answer', tag: '+1000' },
      { icon: '🤫', label: "Can't buzz on your own" }
    ],
    name: 'Inside Jokes',
    icon: '🤫',
    color: '#14b8a6',
    tagline: 'Your own questions. Your own jokes.',
    how: [
      'In the lobby, everyone writes questions on their phone, with the right answer. Like "Who fell in the lake last summer?"',
      'In the game, buzz in and pick the answer from 4. The wrong ones come from the other answers!',
      "Buzz early for more points. A wrong pick locks you out. You can't buzz on your own question.",
      'The questions are only kept for this game.'
    ],
    min: 2,
    lengths: {
      quick: { label: 'Quick', detail: 'up to 8 questions', rounds: 8 },
      full: { label: 'Full', detail: 'up to 15 questions', rounds: 15 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true }
    }
  },
  know: {
    id: 'know',
    group: 'social',
    steps: [
      { icon: '✍️', label: 'Answer questions about yourself' },
      { icon: '🤔', label: "Guess your friends' answers", tag: '+500' },
      { icon: '🥰', label: 'Friends knew you?', tag: '+250 each' }
    ],
    name: 'Who Knows Who',
    icon: '🤝',
    color: '#8b5cf6',
    tagline: 'How well do you know your friends?',
    how: [
      'Everyone secretly answers a few questions about themselves, like "Your dream holiday spot?".',
      'Then the big screen asks about one player, with 4 options to pick from.',
      'Guess right: +500. The player it is about gets +250 for every friend who knew.',
      'In teams, your points go to your team.'
    ],
    min: 3,
    lengths: {
      quick: { label: 'Quick', detail: '2 questions each · ~6 min', rounds: 2, qs: 8 },
      full: { label: 'Full', detail: '3 questions each · ~10 min', rounds: 3, qs: 12 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 1, qs: 3, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 1, qs: 4, hidden: true }
    }
  },
  ladder: {
    id: 'ladder',
    group: 'trivia',
    steps: [
      { icon: '🪜', label: 'Clues appear one by one' },
      { icon: '🤔', label: 'Who or what is it?' },
      { icon: '🔒', label: 'Lock in early', tag: 'more points' },
      { icon: '🔥', label: 'Right in a row', tag: 'streak' }
    ],
    name: 'Clue Ladder',
    icon: '🪜',
    color: '#0ea5e9',
    tagline: 'Fewer clues, more points. How brave are you?',
    how: [
      'A mystery person, place or thing. Clues show up one at a time, from hard to easy.',
      'Six answers are on your phone. Lock one in whenever you think you know it.',
      'Lock in on the 1st clue for 1000 points, then 800, 600, 400, 200. A wrong answer gets nothing.',
      'Right answers in a row build a 🔥 streak for bonus points. In teams, everyone answers and the team gets its average.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '8 mysteries · ~10 min', rounds: 8 },
      full: { label: 'Full', detail: '14 mysteries · ~18 min', rounds: 14 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 3, hidden: true }
    }
  },
  top5: {
    id: 'top5',
    group: 'trivia',
    steps: [
      { icon: '🏅', label: 'A top 5 list' },
      { icon: '🔟', label: '10 options, 5 are right' },
      { icon: '👆', label: 'Pick your 5', tag: '+200 each' },
      { icon: '🎯', label: 'All five right', tag: '+500' }
    ],
    name: 'Top 5',
    icon: '🏅',
    color: '#f59e0b',
    tagline: 'Five are in the list. Five are fakes.',
    how: [
      'A list appears, like "The 5 biggest countries". Ten options, but only five are in the top 5.',
      'Pick up to five on your phone and lock them in. Talk it over: you have time!',
      '+200 for every right pick, and +500 more for all five. The list is revealed from #5 to #1.',
      'In teams, everyone picks and the team gets its average.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '6 lists · ~10 min', rounds: 6 },
      full: { label: 'Full', detail: '10 lists · ~16 min', rounds: 10 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 2, hidden: true }
    }
  },
  hilo: {
    id: 'hilo',
    group: 'trivia',
    steps: [
      { icon: '⚖️', label: 'Two things' },
      { icon: '👆', label: 'Which is more?' },
      { icon: '⚡', label: 'Right and fast', tag: 'up to 500' },
      { icon: '🔥', label: 'Build a streak', tag: 'bonus' }
    ],
    name: 'Higher or Lower',
    icon: '⚖️',
    color: '#10b981',
    tagline: 'Which is bigger, older, taller? Quick!',
    how: [
      'Two things appear on the big screen: which one is bigger, older, taller, longer…?',
      'Tap your pick on your phone. Right = 300 points, plus up to 200 for being fast.',
      'Every right answer in a row grows your 🔥 streak: +50 more for each one.',
      'In teams, everyone answers and the team gets its average.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '12 pairs · ~6 min', rounds: 12 },
      full: { label: 'Full', detail: '20 pairs · ~10 min', rounds: 20 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 3, hidden: true },
      mix: { label: 'Mix', detail: 'mix', rounds: 6, hidden: true }
    }
  },
  showdown: {
    id: 'showdown',
    group: 'trivia',
    steps: [
      { icon: '🎡', label: 'Spin a category' },
      { icon: '🎲', label: 'Bet ×1, ×2 or ×3' },
      { icon: '✅', label: 'Answer right', tag: '+500 × bet' },
      { icon: '⚔️', label: 'Top 2 in the final showdown' }
    ],
    name: 'Showdown',
    icon: '⚔️',
    color: '#e11d48',
    tagline: 'Spin, bet, answer. Then the top two fight it out.',
    how: [
      'The wheel picks a category. The player in last place gets to pick instead every few rounds.',
      'See the category, then bet: Safe ×1, Bold ×2 (wrong = −250) or All-in ×3 (wrong = −500).',
      'Answer on your phone: 500 points × your bet, plus a speed bonus. 3 right in a row = 🔥 streak bonus.',
      'Then the top two face off in the final, 5 questions. Everyone else backs a finalist for +500 if they win!'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '10 questions + final · ~15 min', rounds: 10 },
      full: { label: 'Full', detail: '18 questions + final · ~25 min', rounds: 18 },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true }
    }
  },
  emoji: {
    id: 'emoji',
    group: 'drawing',
    steps: [
      { icon: '🤫', label: 'Pick a secret phrase' },
      { icon: '🎭', label: 'Build clues with emojis' },
      { icon: '⌨️', label: 'Everyone guesses live' },
      { icon: '⚡', label: 'Faster = more points' }
    ],
    name: 'Emoji Charades',
    icon: '🎭',
    color: '#f59e0b',
    tagline: 'Clues in emojis only. Can they guess it?',
    how: [
      'One player picks a secret movie, food, or phrase.',
      'They build clues using up to 6 emojis from the palette (no letters!).',
      'Everyone else types guesses live on their phone. Faster guesses score more.',
      'The clue-giver scores for every correct guess. Hard phrases pay double.'
    ],
    min: 2,
    lengths: {
      quick: { label: 'Quick', detail: 'Everyone clues once · ~7 min', perPlayer: 1, minRounds: 3, maxRounds: 6 },
      full: { label: 'Full', detail: 'Everyone clues twice · ~14 min', perPlayer: 2, minRounds: 6, maxRounds: 12 },
      mix: { label: 'Mix', detail: 'mix', perPlayer: 1, minRounds: 2, maxRounds: 2, hidden: true },
      tiny: { label: 'Tiny', detail: 'test', perPlayer: 1, minRounds: 1, maxRounds: 1, hidden: true }
    }
  },
  caption: {
    id: 'caption',
    group: 'social',
    steps: [
      { icon: '📸', label: 'See the scene' },
      { icon: '✍️', label: 'Write a funny caption' },
      { icon: '⚔️', label: 'Captions clash 1v1' },
      { icon: '🏆', label: 'Funniest line wins' }
    ],
    name: 'Caption Clash',
    icon: '📸',
    color: '#ec4899',
    tagline: 'Caption the scene, then battle head to head.',
    how: [
      'A landmark photo and prompt appear on the big screen.',
      'Everyone secretly writes their funniest caption on their phone.',
      'Captions go head to head in 1v1 battles while everyone else votes.',
      'Earn +250 per vote, +400 for winning the clash, and +200 for a clean sweep!'
    ],
    min: 2,
    lengths: {
      quick: { label: 'Quick', detail: '3 scenes · ~8 min', rounds: 3 },
      full: { label: 'Full', detail: '5 scenes · ~14 min', rounds: 5 },
      mix: { label: 'Mix', detail: 'mix', rounds: 1, hidden: true },
      tiny: { label: 'Tiny', detail: 'test', rounds: 1, hidden: true }
    }
  },
  buckets: {
    id: 'buckets',
    group: 'trivia',
    steps: [
      { icon: '🗂️', label: 'See two buckets' },
      { icon: '⚡', label: 'Sort each item fast' },
      { icon: '✅', label: 'Right = +points' },
      { icon: '🔥', label: 'Keep your streak alive' }
    ],
    name: 'Two Buckets',
    icon: '🗂️',
    color: '#14b8a6',
    tagline: 'IKEA or Swedish town? Sort fast!',
    how: [
      'Each burst gives two buckets — like IKEA vs Swedish Town, or Real Animal vs Fake.',
      'Tap the right bucket on your phone as fast as you can.',
      'Right = 300 + speed bonus, plus a growing streak bonus for consecutive hits.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '10 items · ~5 min', rounds: 10 },
      full: { label: 'Full', detail: '16 items · ~8 min', rounds: 16 },
      mix: { label: 'Mix', detail: 'mix', rounds: 4, hidden: true },
      tiny: { label: 'Tiny', detail: 'test', rounds: 2, hidden: true }
    }
  },
  auction: {
    id: 'auction',
    group: 'trivia',
    steps: [
      { icon: '🔨', label: 'Bid how many you can name' },
      { icon: '⬆️', label: 'Outbid or pass' },
      { icon: '⌨️', label: 'Winner names them fast' },
      { icon: '💥', label: 'Deliver or bust!' }
    ],
    name: 'Bid & Name',
    icon: '🔨',
    color: '#f97316',
    tagline: 'Bid high, then prove you can name them all.',
    how: [
      'A broad category appears — like Pixar Movies or European Capitals.',
      'Bid how many you think you can name before time runs out, or pass.',
      'The highest bidder has to type that many unique valid answers.',
      'Hit your bid for big points! Bust, and everyone else scores a bluff bonus.'
    ],
    min: 1,
    lengths: {
      quick: { label: 'Quick', detail: '4 auctions · ~8 min', rounds: 4 },
      full: { label: 'Full', detail: '7 auctions · ~14 min', rounds: 7 },
      mix: { label: 'Mix', detail: 'mix', rounds: 2, hidden: true },
      tiny: { label: 'Tiny', detail: 'test', rounds: 1, hidden: true }
    }
  }
};

// Pace (picked by the VIP in the lobby): x stretches the answer timers. On Quick, result screens
// move on by themselves; on Normal and Relaxed they wait for the VIP to tap Next.
export const PACE = {
  quick: { label: 'Quick', icon: '⚡', x: 1, detail: 'Short timers, results move on by themselves' },
  normal: { label: 'Normal', icon: '🙂', x: 1.4, detail: 'Longer timers, the VIP taps Next after results' },
  relaxed: { label: 'Relaxed', icon: '🛋️', x: 1.9, detail: 'Lots of time to talk it over, the VIP taps Next' }
};

export const MODE_LIST = ['mix', 'showdown', 'board', 'wedge', 'ladder', 'top5', 'hilo', 'buckets', 'auction', 'fakeout', 'pindrop', 'closest', 'timeline', 'peek', 'hum', 'caption', 'whowrote', 'oddone', 'hottake', 'know', 'jokes', 'doodle', 'emoji', 'scribble', 'sketch', 'reflex', 'blackjack'];

// Mode groups for the picker, home page and How to play page.
export const GROUPS = [
  { id: 'mix', label: 'Mix', icon: '🎲' },
  { id: 'trivia', label: 'Trivia', icon: '🧠' },
  { id: 'social', label: 'Social', icon: '💬' },
  { id: 'drawing', label: 'Drawing', icon: '✏️' },
  { id: 'action', label: 'Action', icon: '⚡' }
];
export const MIX_GROUP_IDS = GROUPS.filter((g) => g.id !== 'mix').map((g) => g.id);
export const modesIn = (g) => MODE_LIST.filter((id) => MODES[id].group === g);
export const GROUP_LIST = GROUPS.filter((g) => modesIn(g.id).length);

// Setup steps for the How to play page.
export const SETUP_STEPS = [
  { icon: '📺', label: 'Open on a big screen' },
  { icon: '📱', label: 'Scan the QR code' },
  { icon: '🧑‍🎨', label: 'Make your character' },
  { icon: '👑', label: 'VIP picks a game' }
];
export const EXTRAS = [
  { icon: '🎽', label: '5+ players = teams' },
  { icon: '👀', label: 'Watch & cheer' },
  { icon: '😂', label: 'Send reactions' },
  { icon: '🎙️', label: 'Lewis hosts' }
];

export function lengthOf(settings) {
  // Party Mix runs one short round of another mode at a time.
  if (settings.game === 'mix' && settings.sub && MODES[settings.sub]?.lengths.mix) return MODES[settings.sub].lengths.mix;
  const m = MODES[settings.game] || MODES.board;
  return m.lengths[settings.length] || m.lengths.quick;
}
