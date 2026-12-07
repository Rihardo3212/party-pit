// Higher or Lower: categories of things with a number each. A pair is two things from one
// category whose numbers are far enough apart (gap), so rough or rounded values never decide it.
// low: true = the smaller number wins ("Which came first?").

export const HILO = [
  {
    id: 'first', q: 'Which came out first?', low: true, unit: '', gap: 2,
    items: [
      ['The iPhone', 2007, '📱'], ['YouTube', 2005, '▶️'], ['Facebook', 2004, '👍'], ['Google', 1998, '🔎'], ['Wikipedia', 2001, '📚'],
      ['Twitter', 2006, '🐦'], ['Instagram', 2010, '📸'], ['Snapchat', 2011, '👻'], ['Spotify', 2008, '🎧'], ['WhatsApp', 2009, '💬'],
      ['Fortnite', 2017, '🪂'], ['Pokémon Red & Green', 1996, '⚡'], ['Super Mario Bros.', 1985, '🍄'], ['Tetris', 1984, '🧱'], ['Pac-Man', 1980, '🟡'],
      ['The Simpsons (TV)', 1989, '🍩'], ['Friends (TV)', 1994, '☕'], ['Toy Story', 1995, '🤠'], ['Shrek', 2001, '🟢'], ['Frozen', 2013, '❄️'],
      ['The first Star Wars film', 1977, '⭐'], ['Jurassic Park (film)', 1993, '🦖'], ['Breaking Bad', 2008, '🧪'], ['Game of Thrones (TV)', 2011, '🐉'],
      ['Stranger Things', 2016, '🚲'], ['The Nintendo Switch', 2017, '🎮'], ['The Nintendo Wii', 2006, '🕹️'], ['The Game Boy', 1989, '👾'],
      ['The first PlayStation', 1994, '🎮'], ['Amazon (the shop)', 1994, '📦'], ['ChatGPT', 2022, '🤖'], ['Uber', 2009, '🚕'],
      ['Airbnb', 2008, '🏠'], ['Windows 95', 1995, '🪟'], ['The Moon landing', 1969, '🌕'], ['The fall of the Berlin Wall', 1989, '🧱'],
      ['The Eiffel Tower opening', 1889, '🗼'], ['The sinking of the Titanic', 1912, '🚢'], ['Barbie', 1959, '👱‍♀️'], ['The Euro coins', 2002, '💶'],
      ['Gmail', 2004, '📧'], ['Google Maps', 2005, '🗺️'], ['The first Harry Potter book', 1997, '⚡'], ['The World Wide Web', 1991, '🌐'], ['Among Us', 2018, '🚀'], ['Wordle', 2021, '🟩'], ['Pokémon Go', 2016, '📍'], ['The first Xbox', 2001, '❎'], ['Titanic (film)', 1997, '🚢'], ['The Lion King (film)', 1994, '🦁'], ['Avatar (film)', 2009, '💙'], ['The iPad', 2010, '📲'], ['Bitcoin', 2009, '🪙']
    ]
  },
  {
    id: 'tall', q: 'Which is taller?', unit: 'm', gap: 1.25,
    items: [
      ['The Eiffel Tower', 330, '🗼'], ['The Statue of Liberty (with base)', 93, '🗽'], ['Big Ben\'s tower', 96, '🕰️'], ['Burj Khalifa', 828, '🏙️'],
      ['The Empire State Building (to the tip)', 443, '🏢'], ['The Leaning Tower of Pisa', 56, '🍕'], ['The Great Pyramid of Giza', 139, '🔺'],
      ['Christ the Redeemer (with base)', 38, '✝️'], ['The CN Tower', 553, '📡'], ['The Shard', 310, '🔷'], ['Taipei 101', 508, '🎋'],
      ['The Golden Gate Bridge towers', 227, '🌉'], ['The Space Needle', 184, '🛸'], ['A giraffe', 5.5, '🦒'], ['A double-decker bus', 4.4, '🚌'],
      ['The Arc de Triomphe', 50, '🏛️'], ['Nelson\'s Column', 52, '🗿'], ['The Atomium', 102, '⚛️'], ['The London Eye', 135, '🎡'],
      ['The Petronas Towers', 452, '🏙️'], ['Tokyo Skytree', 634, '🗼'], ['A basketball hoop', 3.05, '🏀'], ['The Washington Monument', 169, '🏛️'], ['The Colosseum', 48, '🏟️'], ['St Paul\'s Cathedral', 111, '⛪'], ['An adult African elephant', 3.3, '🐘']
    ]
  },
  {
    id: 'peak', q: 'Which mountain is higher?', unit: 'm', gap: 1.15,
    items: [
      ['Mount Everest', 8849, '🏔️'], ['Kilimanjaro', 5895, '🦁'], ['Mont Blanc', 4806, '⛷️'], ['Mount Fuji', 3776, '🗻'], ['Ben Nevis', 1345, '🐑'],
      ['The Matterhorn', 4478, '🍫'], ['Mount Kosciuszko', 2228, '🦘'], ['Denali', 6190, '🐻'], ['Aconcagua', 6961, '🦙'], ['Mount Olympus', 2918, '⚡'],
      ['Mount Etna', 3400, '🌋'], ['Snowdon (Yr Wyddfa)', 1085, '🐑'], ['Mount Vesuvius', 1281, '🌋'], ['K2', 8611, '❄️'],
      ['Mount Elbrus', 5642, '🐻'], ['Mount Kenya', 5199, '🦒'], ['Mount Rainier', 4392, '🌲'], ['The Zugspitze', 2962, '🥨'], ['Table Mountain', 1085, '🍽️'], ['Mount Kinabalu', 4095, '🐒']
    ]
  },
  {
    id: 'pop', q: 'Which country has more people?', unit: 'million', gap: 1.3,
    items: [
      ['Japan', 124, '🗾'], ['Germany', 84, '🥨'], ['United Kingdom', 68, '💂'], ['Canada', 40, '🍁'], ['Australia', 27, '🦘'],
      ['Spain', 48, '💃'], ['Italy', 59, '🍕'], ['Brazil', 212, '🦜'], ['Mexico', 130, '🌮'], ['Egypt', 114, '🐫'], ['Nigeria', 230, '🥁'],
      ['Russia', 144, '❄️'], ['Indonesia', 280, '🌋'], ['Vietnam', 100, '🍜'], ['Thailand', 71, '🐘'], ['South Korea', 52, '🎤'],
      ['Argentina', 46, '🥩'], ['Poland', 37, '🥟'], ['Netherlands', 18, '🌷'], ['Sweden', 10.5, '🦌'], ['Norway', 5.5, '🎿'],
      ['Ireland', 5.3, '☘️'], ['New Zealand', 5.2, '🥝'], ['Portugal', 10.4, '🐓'], ['Switzerland', 8.9, '🧀'], ['Chile', 20, '🌶️'],
      ['Peru', 34, '🦙'], ['Colombia', 53, '☕'], ['Kenya', 56, '🦒'], ['South Africa', 63, '🦓'], ['Iceland', 0.39, '♨️'], ['Ethiopia', 130, '🏃'],
      ['India', 1440, '🐅'], ['China', 1410, '🐼'], ['United States', 340, '🗽'], ['France', 68, '🥐'], ['Türkiye', 86, '🧿'], ['Philippines', 115, '🏝️'], ['Pakistan', 245, '🏏'], ['Bangladesh', 173, '🛺'], ['Latvia', 1.9, '🌲'], ['Denmark', 5.9, '🧱'], ['Finland', 5.6, '🧖'], ['Greece', 10.4, '🏛️'], ['Morocco', 37, '🐪']
    ]
  },
  {
    id: 'area', q: 'Which is bigger?', unit: 'km²', gap: 1.3,
    items: [
      ['Russia', 17100000, '❄️'], ['Canada', 9980000, '🍁'], ['Brazil', 8510000, '🦜'], ['Australia', 7690000, '🦘'], ['India', 3290000, '🐅'],
      ['Argentina', 2780000, '🥩'], ['Greenland', 2170000, '🧊'], ['Mexico', 1960000, '🌮'], ['Egypt', 1000000, '🐫'], ['Texas', 696000, '🤠'],
      ['France', 644000, '🥐'], ['Spain', 506000, '💃'], ['California', 424000, '🌴'], ['Japan', 378000, '🗾'], ['Germany', 357000, '🥨'],
      ['Italy', 301000, '🍕'], ['New Zealand', 268000, '🥝'], ['United Kingdom', 243000, '💂'], ['Iceland', 103000, '♨️'], ['Portugal', 92000, '🐓'],
      ['Ireland', 70000, '☘️'], ['Switzerland', 41000, '🧀'], ['Belgium', 31000, '🧇'], ['Alaska', 1720000, '🐻'], ['Cuba', 110000, '🏝️'],
      ['China', 9600000, '🐼'], ['United States', 9830000, '🗽'], ['Kazakhstan', 2720000, '🐎'], ['Saudi Arabia', 2150000, '🐪'], ['Madagascar', 587000, '🦎'], ['Latvia', 64600, '🌲'], ['Sweden', 450000, '🦌'], ['Poland', 313000, '🥟'], ['Greece', 132000, '🏛️'], ['Luxembourg', 2586, '🏰'], ['Malta', 316, '⛵'], ['Florida', 170000, '🐊']
    ]
  },
  {
    id: 'river', q: 'Which river is longer?', unit: 'km', gap: 1.25,
    items: [
      ['The Nile', 6650, '🐊'], ['The Thames', 346, '⛵'], ['The Danube', 2850, '🎻'], ['The Rhine', 1230, '🍷'], ['The Seine', 777, '🗼'],
      ['The Mekong', 4350, '🛶'], ['The Ganges', 2525, '🌅'], ['The Loire', 1006, '🏰'], ['The Tiber', 406, '🏛️'], ['The Yangtze', 6300, '🐼'],
      ['The Congo', 4700, '🦍'], ['The Volga', 3530, '🚢'], ['The Shannon', 360, '☘️'], ['The Zambezi', 2574, '💦'], ['The Colorado', 2330, '🏜️'],
      ['The Amazon', 6400, '🦜'], ['The Mississippi', 3730, '🛥️'], ['The Rhône', 813, '🍇'], ['The Elbe', 1094, '⚓'], ['The Daugava', 1020, '🌲'], ['The Indus', 3180, '🐅'], ['The Niger', 4180, '🐊'], ['The Euphrates', 2800, '🏺'], ['The Yukon', 3190, '🐻'], ['The Murray', 2508, '🦘']
    ]
  },
  {
    id: 'heavy', q: 'Which animal is heavier?', unit: 'kg', gap: 1.6,
    items: [
      ['An African elephant', 6000, '🐘'], ['A blue whale', 150000, '🐋'], ['A hippo', 1500, '🦛'], ['A polar bear', 450, '🐻‍❄️'],
      ['A gorilla', 160, '🦍'], ['A lion', 190, '🦁'], ['A horse', 500, '🐎'], ['An ostrich', 120, '🪶'], ['A red kangaroo', 85, '🦘'],
      ['An emperor penguin', 30, '🐧'], ['A house cat', 4.5, '🐈'], ['A great white shark', 1100, '🦈'], ['A chicken', 2.5, '🐔'], ['A giant panda', 110, '🐼'],
      ['A giraffe', 1200, '🦒'], ['A white rhino', 2300, '🦏'], ['A grizzly bear', 270, '🐻'], ['A tiger', 220, '🐅'], ['A cow', 700, '🐄'], ['A human', 70, '🧍'], ['A golden retriever', 30, '🐕'], ['A walrus', 1200, '🦭'], ['A saltwater crocodile', 500, '🐊']
    ]
  },
  {
    id: 'fast', q: 'Which is faster?', unit: 'km/h', gap: 1.3,
    items: [
      ['A cheetah', 110, '🐆'], ['A peregrine falcon (diving)', 390, '🦅'], ['A pronghorn', 88, '🦌'], ['A lion', 80, '🦁'], ['A greyhound', 72, '🐕'],
      ['A racehorse', 70, '🐎'], ['An ostrich', 70, '🪶'], ['A giraffe', 60, '🦒'], ['A grizzly bear', 56, '🐻'], ['Usain Bolt', 44, '🏃'],
      ['An elephant', 40, '🐘'], ['A house cat', 48, '🐈'], ['A hippo', 30, '🦛'], ['A chicken', 14, '🐔'], ['A garden snail', 0.05, '🐌'], ['A three-toed sloth', 0.25, '🦥']
    ]
  },
  {
    id: 'lives', q: 'Which usually lives longer?', unit: 'years', gap: 1.6,
    items: [
      ['A bowhead whale', 200, '🐋'], ['A giant tortoise', 150, '🐢'], ['A human', 80, '🧍'], ['An elephant', 65, '🐘'], ['A macaw', 60, '🦜'],
      ['A horse', 28, '🐎'], ['A house cat', 15, '🐈'], ['A dog', 12, '🐕'], ['A goldfish', 10, '🐠'], ['A pet rabbit', 9, '🐇'],
      ['A hamster', 2.5, '🐹'], ['A mouse', 1, '🐁']
    ]
  }
];

export const hiloCat = (id) => HILO.find((c) => c.id === id) || null;
