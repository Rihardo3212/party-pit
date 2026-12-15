// Emoji Charades prompts and curated emoji palette.
// Prompts are grouped by difficulty (easy ×1, medium ×1.5, hard ×2), each with a short category hint
// and optional accepted aliases for matchGuess().

export const DIFFICULTY = {
  easy: { label: 'Easy', mult: 1 },
  medium: { label: 'Medium', mult: 1.5 },
  hard: { label: 'Hard', mult: 2 }
};

export const EMOJI_PALETTE = [
  // People & faces
  '😀', '😂', '😱', '😎', '😴', '😡', '🥳', '👻', '👽', '🤖', '👑', '🧙', '🦸', '🕵️', '👩‍🚀', '🏴‍☠️',
  // Animals
  '🐶', '🐱', '🦁', '🐘', '🦈', '🐧', '🦋', '🐝', '🕷️', '🦖', '🐉', '🦉', '🐠', '🐎', '🐻', '🐍',
  // Food & drink
  '🍕', '🍔', '🌭', '🍦', '🎂', '🍌', '🍎', '☕', '🍿', '🌮', '🧀', '🌶️', '🍩', '🍪', '🍉', '🍳',
  // Nature & weather
  '☀️', '🌙', '⭐', '🌈', '🔥', '❄️', '⚡', '🌊', '🌋', '🌍', '🌲', '🌻', '🍄', '🌵', '⛈️', '💨',
  // Places & travel
  '🏠', '🏰', '🏝️', '🏔️', '🚗', '🚀', '✈️', '🚢', '🚂', '🚲', '🗺️', '⛺', '🗽', '🎡', '🏥', '🏫',
  // Objects & actions
  '⏰', '💡', '🔑', '💎', '💰', '🎁', '🎈', '🎸', '🎬', '📚', '⚽', '🏆', '⚔️', '🔮', '💣', '❤️',
  '💔', '👀', '🧠', '🦶', '💪', '🏃', '💃', '💤', '🎵', '📱', '💻', '📷', '🧭', '🧲', '🪞', '🧸'
];

export const EMOJI_PROMPTS = {
  easy: [
    { word: 'spider man', cat: 'Movie', alts: ['spiderman'] },
    { word: 'ice cream', cat: 'Food' },
    { word: 'birthday cake', cat: 'Food' },
    { word: 'lion king', cat: 'Movie', alts: ['the lion king'] },
    { word: 'star wars', cat: 'Movie' },
    { word: 'hot dog', cat: 'Food', alts: ['hotdog'] },
    { word: 'sunflower', cat: 'Nature', alts: ['sun flower'] },
    { word: 'snow white', cat: 'Movie' },
    { word: 'finding nemo', cat: 'Movie' },
    { word: 'harry potter', cat: 'Movie' },
    { word: 'rainbow', cat: 'Nature' },
    { word: 'campfire', cat: 'Thing', alts: ['camp fire'] },
    { word: 'pizza delivery', cat: 'Action' },
    { word: 'banana split', cat: 'Food' },
    { word: 'fireworks', cat: 'Thing', alts: ['firework'] },
    { word: 'snowman', cat: 'Thing', alts: ['snow man'] },
    { word: 'pirate ship', cat: 'Thing' },
    { word: 'movie night', cat: 'Activity' },
    { word: 'rock star', cat: 'Person', alts: ['rockstar'] },
    { word: 'iceberg', cat: 'Nature', alts: ['ice berg'] },
    { word: 'apple pie', cat: 'Food' },
    { word: 'road trip', cat: 'Activity' },
    { word: 'goldfish', cat: 'Animal', alts: ['gold fish'] },
    { word: 'honeybee', cat: 'Animal', alts: ['honey bee', 'bee'] },
    { word: 'space ship', cat: 'Thing', alts: ['spaceship', 'rocket ship'] },
    { word: 'popcorn', cat: 'Food', alts: ['pop corn'] },
    { word: 'cupcake', cat: 'Food', alts: ['cup cake'] },
    { word: 'dragonfly', cat: 'Animal', alts: ['dragon fly'] },
    { word: 'moonwalk', cat: 'Action', alts: ['moon walk'] },
    { word: 'sleeping bag', cat: 'Thing' },
    { word: 'lighthouse', cat: 'Place', alts: ['light house'] },
    { word: 'treehouse', cat: 'Place', alts: ['tree house'] },
    { word: 'watermelon', cat: 'Food', alts: ['water melon'] },
    { word: 'starfish', cat: 'Animal', alts: ['star fish'] },
    { word: 'football', cat: 'Sport', alts: ['soccer'] },
    { word: 'heartbreak', cat: 'Feeling', alts: ['broken heart', 'heart break'] }
  ],
  medium: [
    { word: 'jurassic park', cat: 'Movie' },
    { word: 'titanic', cat: 'Movie' },
    { word: 'ghostbusters', cat: 'Movie', alts: ['ghost busters'] },
    { word: 'time travel', cat: 'Sci-Fi' },
    { word: 'couch potato', cat: 'Phrase' },
    { word: 'brain freeze', cat: 'Phrase' },
    { word: 'night owl', cat: 'Phrase' },
    { word: 'treasure map', cat: 'Thing' },
    { word: 'black hole', cat: 'Space' },
    { word: 'polar bear', cat: 'Animal' },
    { word: 'cat burglar', cat: 'Person' },
    { word: 'shark week', cat: 'TV' },
    { word: 'space station', cat: 'Space' },
    { word: 'alarm clock', cat: 'Thing' },
    { word: 'desert island', cat: 'Place', alts: ['stranded'] },
    { word: 'cold feet', cat: 'Phrase' },
    { word: 'crystal ball', cat: 'Thing' },
    { word: 'fire alarm', cat: 'Thing' },
    { word: 'haunted house', cat: 'Place' },
    { word: 'magic carpet', cat: 'Thing' },
    { word: 'money tree', cat: 'Phrase' },
    { word: 'roller coaster', cat: 'Place', alts: ['rollercoaster'] },
    { word: 'hot potato', cat: 'Phrase' },
    { word: 'bookworm', cat: 'Person', alts: ['book worm'] },
    { word: 'thunderstorm', cat: 'Weather', alts: ['thunder storm'] },
    { word: 'early bird', cat: 'Phrase' },
    { word: 'sweet tooth', cat: 'Phrase' },
    { word: 'dark horse', cat: 'Phrase' },
    { word: 'wild goose chase', cat: 'Phrase' },
    { word: 'storm in a teacup', cat: 'Phrase' },
    { word: 'home run', cat: 'Sport', alts: ['homerun'] },
    { word: 'king kong', cat: 'Movie' },
    { word: 'toy story', cat: 'Movie' },
    { word: 'wizard of oz', cat: 'Movie', alts: ['the wizard of oz'] },
    { word: 'frozen', cat: 'Movie' },
    { word: 'jaws', cat: 'Movie' }
  ],
  hard: [
    { word: 'butterfly effect', cat: 'Phrase', alts: ['the butterfly effect'] },
    { word: 'elephant in the room', cat: 'Phrase' },
    { word: 'back to the future', cat: 'Movie' },
    { word: 'trojan horse', cat: 'History' },
    { word: 'silver lining', cat: 'Phrase' },
    { word: 'quantum leap', cat: 'Phrase' },
    { word: 'piece of cake', cat: 'Phrase' },
    { word: 'break a leg', cat: 'Phrase' },
    { word: 'spill the beans', cat: 'Phrase' },
    { word: 'time flies', cat: 'Phrase' },
    { word: 'raining cats and dogs', cat: 'Phrase' },
    { word: 'bite the bullet', cat: 'Phrase' },
    { word: 'needle in a haystack', cat: 'Phrase' },
    { word: 'when pigs fly', cat: 'Phrase' },
    { word: 'kill two birds with one stone', cat: 'Phrase' },
    { word: 'the matrix', cat: 'Movie', alts: ['matrix'] },
    { word: 'lord of the rings', cat: 'Movie', alts: ['the lord of the rings'] },
    { word: 'pirates of the caribbean', cat: 'Movie' },
    { word: 'beauty and the beast', cat: 'Movie' },
    { word: 'fast and furious', cat: 'Movie', alts: ['the fast and the furious'] },
    { word: 'charlie and the chocolate factory', cat: 'Movie', alts: ['willy wonka'] },
    { word: 'alice in wonderland', cat: 'Movie' },
    { word: 'home alone', cat: 'Movie' },
    { word: 'et', cat: 'Movie', alts: ['e t', 'extra terrestrial'] },
    { word: 'planet of the apes', cat: 'Movie' },
    { word: 'mission impossible', cat: 'Movie' },
    { word: 'once in a blue moon', cat: 'Phrase' },
    { word: 'burning the midnight oil', cat: 'Phrase', alts: ['burn the midnight oil'] },
    { word: 'donkey kong', cat: 'Game' },
    { word: 'pac man', cat: 'Game', alts: ['pacman'] }
  ]
};
