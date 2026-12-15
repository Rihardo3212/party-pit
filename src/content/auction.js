// Bid & Name (Auction Trivia): broad, fun categories with generous alias lists.
// Each item is either a string or [canonical, ...aliases].

export const AUCTION_CATS = [
  {
    id: 'eu-capitals',
    icon: '🇪🇺',
    title: 'European Capital Cities',
    items: [
      'Paris', 'London', 'Berlin', 'Madrid', 'Rome', 'Lisbon', 'Amsterdam', 'Brussels', 'Vienna', 'Prague',
      'Warsaw', 'Budapest', 'Athens', 'Dublin', 'Stockholm', 'Oslo', 'Copenhagen', 'Helsinki', 'Reykjavik',
      'Bern', 'Riga', 'Tallinn', 'Vilnius', 'Sofia', 'Bucharest', 'Zagreb', 'Ljubljana', 'Bratislava',
      'Belgrade', 'Sarajevo', 'Skopje', 'Tirana', 'Podgorica', ['Kyiv', 'Kiev'], 'Minsk', 'Chisinau',
      'Valletta', 'Nicosia', 'Luxembourg', 'Monaco', ['Andorra la Vella', 'Andorra'], 'San Marino',
      ['Vatican City', 'Vatican'], 'Pristina', 'Moscow', 'Ankara'
    ]
  },
  {
    id: 'pixar',
    icon: '🎬',
    title: 'Pixar Movies',
    items: [
      'Toy Story', ['Toy Story 2', 'Toy Story Two'], ['Toy Story 3', 'Toy Story Three'], ['Toy Story 4', 'Toy Story Four'],
      ["A Bug's Life", 'Bugs Life'], ['Monsters, Inc.', 'Monsters Inc'], 'Monsters University', 'Finding Nemo', 'Finding Dory',
      ['The Incredibles', 'Incredibles'], 'Incredibles 2', 'Cars', 'Cars 2', 'Cars 3', 'Ratatouille',
      ['WALL-E', 'Wall E', 'Walle'], 'Up', 'Brave', 'Inside Out', 'Inside Out 2',
      ['The Good Dinosaur', 'Good Dinosaur'], 'Coco', 'Onward', 'Soul', 'Luca', 'Turning Red',
      'Lightyear', 'Elemental', 'Elio'
    ]
  },
  {
    id: 'elements',
    icon: '🧪',
    title: 'Chemical Elements',
    items: [
      'Hydrogen', 'Helium', 'Lithium', 'Beryllium', 'Boron', 'Carbon', 'Nitrogen', 'Oxygen', 'Fluorine', 'Neon',
      'Sodium', 'Magnesium', ['Aluminum', 'Aluminium'], 'Silicon', 'Phosphorus', 'Sulfur', 'Chlorine', 'Argon',
      'Potassium', 'Calcium', 'Titanium', 'Chromium', 'Manganese', 'Iron', 'Cobalt', 'Nickel', 'Copper', 'Zinc',
      'Arsenic', 'Bromine', 'Krypton', 'Silver', 'Tin', 'Iodine', 'Xenon', 'Cesium', 'Barium', 'Tungsten',
      'Platinum', 'Gold', 'Mercury', 'Lead', 'Bismuth', 'Radon', 'Radium', 'Uranium', 'Plutonium', 'Gallium',
      'Germanium', 'Selenium', 'Strontium', 'Cadmium', 'Antimony', 'Osmium', 'Iridium', 'Thorium'
    ]
  },
  {
    id: 'us-states',
    icon: '🇺🇸',
    title: 'US States',
    items: [
      'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia',
      'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland',
      'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey',
      'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina',
      'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'
    ]
  },
  {
    id: 'instruments',
    icon: '🎸',
    title: 'Musical Instruments',
    items: [
      'Piano', 'Guitar', 'Violin', 'Cello', 'Viola', ['Double Bass', 'Upright Bass', 'Bass'], 'Drums', 'Flute',
      'Clarinet', 'Oboe', 'Bassoon', 'Saxophone', 'Trumpet', 'Trombone', 'Tuba', ['French Horn', 'Horn'],
      'Harp', 'Banjo', 'Ukulele', 'Mandolin', 'Accordion', 'Harmonica', 'Bagpipes', 'Xylophone', 'Marimba',
      'Tambourine', 'Triangle', 'Cymbals', 'Bongos', 'Congas', 'Organ', 'Harpsichord', 'Sitar', 'Lute',
      'Recorder', 'Piccolo', 'Kazoo', 'Synthesizer', 'Glockenspiel', 'Cajon', 'Didgeridoo', 'Kalimba', 'Ocarina'
    ]
  },
  {
    id: 'pasta',
    icon: '🍝',
    title: 'Types of Pasta',
    items: [
      'Spaghetti', 'Penne', 'Fusilli', 'Farfalle', 'Rigatoni', 'Macaroni', 'Fettuccine', 'Linguine', 'Tagliatelle',
      'Pappardelle', ['Lasagna', 'Lasagne'], 'Ravioli', 'Tortellini', 'Gnocchi', 'Orzo', 'Bucatini', 'Orecchiette',
      'Cannelloni', 'Manicotti', 'Ziti', 'Cavatappi', 'Rotini', 'Vermicelli', ['Angel Hair', 'Capellini'],
      ['Shells', 'Conchiglie'], 'Paccheri', 'Ditalini', 'Gemelli', 'Radiatori', 'Tortelloni', 'Agnolotti'
    ]
  },
  {
    id: 'dogs',
    icon: '🐶',
    title: 'Dog Breeds',
    items: [
      ['Labrador Retriever', 'Labrador', 'Lab'], ['Golden Retriever', 'Golden'], ['German Shepherd', 'Alsatian'],
      'Bulldog', 'French Bulldog', 'Poodle', 'Beagle', 'Rottweiler', ['Yorkshire Terrier', 'Yorkie'],
      'Boxer', 'Dachshund', ['Siberian Husky', 'Husky'], 'Great Dane', 'Doberman', ['Shih Tzu', 'Shihtzu'],
      'Chihuahua', 'Pomeranian', 'Pug', 'Corgi', 'Border Collie', 'Australian Shepherd', 'Cocker Spaniel',
      'Dalmatian', 'Maltese', 'Greyhound', 'Whippet', 'Samoyed', 'Akita', ['Shiba Inu', 'Shiba'],
      'Saint Bernard', 'Basset Hound', 'Bloodhound', 'Pitbull', 'Chow Chow', 'Bichon Frise', 'Newfoundland',
      'Bernese Mountain Dog', 'Jack Russell', 'Boston Terrier', 'Cavalier King Charles Spaniel'
    ]
  },
  {
    id: 'sports',
    icon: '🏅',
    title: 'Olympic Sports',
    items: [
      'Swimming', 'Diving', 'Water Polo', ['Athletics', 'Track and Field', 'Running'], 'Gymnastics', 'Basketball',
      ['Football', 'Soccer'], 'Volleyball', 'Beach Volleyball', 'Tennis', ['Table Tennis', 'Ping Pong'], 'Badminton',
      'Boxing', 'Wrestling', 'Judo', 'Taekwondo', 'Fencing', 'Archery', 'Shooting', 'Weightlifting', 'Cycling',
      'Rowing', 'Canoeing', 'Sailing', 'Equestrian', 'Triathlon', 'Golf', 'Rugby', 'Handball', 'Field Hockey',
      'Skateboarding', 'Surfing', ['Sport Climbing', 'Climbing'], 'Breaking', 'Ice Hockey', 'Figure Skating',
      'Speed Skating', 'Curling', 'Skiing', 'Snowboarding', 'Biathlon', 'Bobsleigh', 'Luge', 'Skeleton', 'Ski Jumping'
    ]
  },
  {
    id: 'fruits',
    icon: '🍓',
    title: 'Fruits',
    items: [
      'Apple', 'Banana', 'Orange', 'Strawberry', 'Blueberry', 'Raspberry', 'Blackberry', 'Grape', 'Watermelon',
      'Cantaloupe', 'Honeydew', 'Pineapple', 'Mango', 'Papaya', 'Kiwi', 'Peach', 'Plum', 'Nectarine', 'Apricot',
      'Cherry', 'Pear', 'Lemon', 'Lime', 'Grapefruit', 'Tangerine', 'Mandarin', 'Clementine', 'Pomegranate',
      'Fig', 'Date', 'Coconut', 'Avocado', 'Tomato', 'Dragonfruit', 'Passionfruit', 'Lychee', 'Guava',
      'Cranberry', 'Persimmon', 'Starfruit', 'Jackfruit', 'Durian', 'Quince', 'Mulberry', 'Gooseberry'
    ]
  },
  {
    id: 'veggies',
    icon: '🥦',
    title: 'Vegetables',
    items: [
      'Carrot', 'Broccoli', 'Cauliflower', 'Spinach', 'Kale', 'Lettuce', 'Cabbage', 'Potato', 'Sweet Potato',
      'Onion', 'Garlic', 'Leek', 'Celery', 'Cucumber', 'Zucchini', 'Courgette', 'Eggplant', 'Aubergine',
      'Bell Pepper', 'Pepper', 'Chili', 'Corn', 'Peas', 'Green Beans', 'Asparagus', 'Artichoke', 'Beetroot',
      'Beet', 'Radish', 'Turnip', 'Parsnip', 'Pumpkin', 'Squash', 'Brussels Sprouts', 'Mushroom', 'Fennel',
      'Okra', 'Bok Choy', 'Arugula', 'Rocket', 'Watercress', 'Endive', 'Shallot', 'Scallion', 'Spring Onion'
    ]
  },
  {
    id: 'cars',
    icon: '🚗',
    title: 'Car Brands',
    items: [
      'Toyota', 'Honda', 'Ford', 'Chevrolet', 'Volkswagen', 'BMW', ['Mercedes-Benz', 'Mercedes'], 'Audi', 'Porsche',
      'Ferrari', 'Lamborghini', 'Maserati', 'Fiat', 'Alfa Romeo', 'Nissan', 'Mazda', 'Subaru', 'Suzuki',
      'Mitsubishi', 'Lexus', 'Hyundai', 'Kia', 'Volvo', 'Saab', 'Renault', 'Peugeot', 'Citroen', 'Bugatti',
      'Jaguar', 'Land Rover', 'Aston Martin', 'Bentley', 'Rolls-Royce', 'McLaren', 'Mini', 'Tesla', 'Jeep',
      'Dodge', 'Chrysler', 'Cadillac', 'Buick', 'GMC', 'Skoda', 'Seat', 'Opel', 'Dacia', 'Rivian', 'Lucid'
    ]
  },
  {
    id: 'boardgames',
    icon: '🎲',
    title: 'Board & Tabletop Games',
    items: [
      'Monopoly', 'Chess', 'Checkers', 'Scrabble', 'Risk', ['Clue', 'Cluedo'], 'Catan', 'Ticket to Ride',
      'Carcassonne', 'Pandemic', 'Codenames', 'Battleship', 'Connect Four', 'Sorry', 'Life', 'Trivial Pursuit',
      'Pictionary', 'Taboo', 'Scattergories', 'Boggle', 'Yahtzee', 'Backgammon', 'Go', 'Othello', 'Reversi',
      'Azul', 'Wingspan', 'Splendor', 'Dixit', '7 Wonders', 'Dominion', 'Twister', 'Operation', 'Jenga',
      'Uno', 'Mahjong', 'Dominoes', 'Mancala', 'Chutes and Ladders', 'Snakes and Ladders', 'Candyland', 'Guess Who'
    ]
  },
  {
    id: 'superheroes',
    icon: '🦸',
    title: 'Superheroes',
    items: [
      ['Spider-Man', 'Spiderman'], 'Batman', 'Superman', 'Wonder Woman', 'Iron Man', 'Captain America', 'Thor',
      ['Hulk', 'The Hulk'], 'Black Widow', 'Hawkeye', 'Black Panther', 'Doctor Strange', 'Scarlet Witch',
      'Vision', ['Ant-Man', 'Antman'], 'Wasp', 'Captain Marvel', 'Star-Lord', 'Groot', 'Rocket Raccoon',
      'Deadpool', 'Wolverine', 'Storm', 'Cyclops', 'Jean Grey', 'Professor X', 'Daredevil', 'Punisher',
      'Luke Cage', 'Jessica Jones', ['The Flash', 'Flash'], 'Aquaman', 'Green Lantern', 'Cyborg', 'Shazam',
      'Supergirl', 'Batgirl', 'Robin', 'Nightwing', 'Green Arrow', 'Silver Surfer', 'Mr Fantastic', 'Invisible Woman', 'Human Torch', 'The Thing'
    ]
  },
  {
    id: 'africa',
    icon: '🌍',
    title: 'Countries in Africa',
    items: [
      'Egypt', 'Morocco', 'Algeria', 'Tunisia', 'Libya', 'South Africa', 'Nigeria', 'Kenya', 'Ethiopia', 'Ghana',
      'Tanzania', 'Uganda', 'Rwanda', 'Senegal', 'Cameroon', 'Angola', 'Mozambique', 'Zimbabwe', 'Zambia',
      'Botswana', 'Namibia', 'Madagascar', 'Sudan', 'South Sudan', 'Somalia', 'Mali', 'Niger', 'Chad',
      ['Ivory Coast', "Cote d'Ivoire"], 'Burkina Faso', 'Benin', 'Togo', 'Liberia', 'Sierra Leone', 'Guinea',
      'Gambia', 'Mauritania', 'Gabon', 'Congo', ['DR Congo', 'Democratic Republic of the Congo'], 'Malawi',
      'Lesotho', 'Eswatini', 'Mauritius', 'Seychelles', 'Cape Verde', 'Eritrea', 'Djibouti', 'Burundi'
    ]
  },
  {
    id: 'asia',
    icon: '🌏',
    title: 'Countries in Asia',
    items: [
      'China', 'Japan', 'India', 'South Korea', 'North Korea', 'Thailand', 'Vietnam', 'Indonesia', 'Philippines',
      'Malaysia', 'Singapore', 'Cambodia', 'Laos', ['Myanmar', 'Burma'], 'Nepal', 'Bhutan', 'Bangladesh',
      'Sri Lanka', 'Pakistan', 'Afghanistan', 'Iran', 'Iraq', 'Saudi Arabia', ['UAE', 'United Arab Emirates'],
      'Qatar', 'Kuwait', 'Oman', 'Yemen', 'Jordan', 'Lebanon', 'Syria', 'Israel', 'Palestine', 'Turkey',
      'Mongolia', 'Kazakhstan', 'Uzbekistan', 'Turkmenistan', 'Kyrgyzstan', 'Tajikistan', 'Georgia', 'Armenia',
      'Azerbaijan', 'Maldives', 'Brunei', 'Taiwan', 'Timor-Leste', 'Bahrain'
    ]
  },
  {
    id: 'americas',
    icon: '🌎',
    title: 'Countries in the Americas',
    items: [
      ['United States', 'USA', 'America'], 'Canada', 'Mexico', 'Brazil', 'Argentina', 'Chile', 'Colombia', 'Peru',
      'Venezuela', 'Ecuador', 'Bolivia', 'Paraguay', 'Uruguay', 'Guyana', 'Suriname', 'Guatemala', 'Belize',
      'Honduras', 'El Salvador', 'Nicaragua', 'Costa Rica', 'Panama', 'Cuba', 'Jamaica', 'Haiti',
      'Dominican Republic', 'Bahamas', 'Barbados', 'Trinidad and Tobago', 'Saint Lucia', 'Grenada', 'Dominica'
    ]
  },
  {
    id: 'pizza',
    icon: '🍕',
    title: 'Pizza Toppings',
    items: [
      'Pepperoni', 'Cheese', 'Mozzarella', 'Mushroom', 'Sausage', 'Bacon', 'Ham', 'Chicken', 'Beef', 'Salami',
      'Prosciutto', 'Anchovies', 'Onion', 'Garlic', 'Bell Pepper', 'Green Pepper', 'Jalapeno', 'Olives',
      'Black Olives', 'Spinach', 'Basil', 'Tomato', 'Pineapple', 'Corn', 'Broccoli', 'Arugula', 'Pesto',
      'Ricotta', 'Parmesan', 'Feta', 'Gorgonzola', 'Artichoke', 'Capers', 'Tuna', 'Shrimp', 'Egg', 'Meatballs', 'BBQ Sauce'
    ]
  },
  {
    id: 'disney',
    icon: '🏰',
    title: 'Disney Animated Movies',
    items: [
      'Snow White', 'Pinocchio', 'Fantasia', 'Dumbo', 'Bambi', 'Cinderella', 'Alice in Wonderland', 'Peter Pan',
      'Lady and the Tramp', 'Sleeping Beauty', '101 Dalmatians', 'The Jungle Book', 'The Aristocats', 'Robin Hood',
      'The Little Mermaid', 'Beauty and the Beast', 'Aladdin', 'The Lion King', 'Pocahontas', 'The Hunchback of Notre Dame',
      'Hercules', 'Mulan', 'Tarzan', "The Emperor's New Groove", 'Atlantis', 'Lilo and Stitch', 'Treasure Planet',
      'Brother Bear', 'The Princess and the Frog', 'Tangled', 'Wreck-It Ralph', 'Frozen', 'Frozen 2', 'Big Hero 6',
      'Zootopia', 'Moana', 'Encanto', 'Raya and the Last Dragon', 'Wish'
    ]
  },
  {
    id: 'videogames',
    icon: '🎮',
    title: 'Video Game Franchises',
    items: [
      ['Mario', 'Super Mario'], ['Zelda', 'The Legend of Zelda'], 'Pokemon', 'Minecraft', 'Fortnite', 'Roblox',
      ['GTA', 'Grand Theft Auto'], 'Call of Duty', 'Halo', 'Tetris', 'Pac-Man', 'Sonic', 'Final Fantasy',
      'Street Fighter', 'Mortal Kombat', 'Tekken', 'Super Smash Bros', 'Mario Kart', 'Animal Crossing',
      'Resident Evil', 'Silent Hill', 'Metal Gear', 'Assassin’s Creed', 'God of War', 'The Last of Us',
      'Uncharted', 'Skyrim', 'Elder Scrolls', 'Fallout', 'The Witcher', 'Dark Souls', 'Elden Ring', 'Cyberpunk',
      'Overwatch', 'League of Legends', 'Dota', 'Counter-Strike', 'Valorant', 'World of Warcraft', 'Diablo',
      'The Sims', 'FIFA', 'Rocket League', 'Among Us', 'Stardew Valley', 'Portal', 'Half-Life', 'Doom', 'Metroid', 'Kirby'
    ]
  },
  {
    id: 'currencies',
    icon: '💵',
    title: 'World Currencies',
    items: [
      ['US Dollar', 'Dollar'], 'Euro', ['British Pound', 'Pound', 'Sterling'], 'Yen', 'Yuan', 'Renminbi',
      ['Swiss Franc', 'Franc'], 'Rupee', 'Peso', 'Ruble', 'Won', 'Krona', 'Krone', 'Real', 'Rand', 'Lira',
      'Dirham', 'Riyal', 'Dinar', 'Baht', 'Ringgit', 'Rupiah', 'Zloty', 'Forint', 'Koruna', 'Leu', 'Shekel',
      'Naira', 'Shilling', 'Hryvnia', 'Tenge', 'Dong', 'Canadian Dollar', 'Australian Dollar', 'New Zealand Dollar', 'Hong Kong Dollar', 'Singapore Dollar'
    ]
  },
  {
    id: 'bones',
    icon: '🦴',
    title: 'Bones in the Human Body',
    items: [
      ['Skull', 'Cranium'], ['Jaw', 'Mandible'], ['Collarbone', 'Clavicle'], ['Shoulder Blade', 'Scapula'],
      ['Breastbone', 'Sternum'], ['Rib', 'Ribs'], ['Spine', 'Vertebra', 'Vertebrae', 'Backbone'], 'Pelvis',
      'Humerus', 'Radius', 'Ulna', 'Femur', ['Kneecap', 'Patella'], 'Tibia', 'Fibula', 'Carpals', 'Metacarpals',
      'Phalanges', 'Tarsals', 'Metatarsals', 'Sacrum', ['Tailbone', 'Coccyx'], 'Maxilla', 'Hyoid', 'Stapes', 'Incus', 'Malleus'
    ]
  },
  {
    id: 'birds',
    icon: '🦜',
    title: 'Types of Birds',
    items: [
      'Eagle', 'Hawk', 'Falcon', 'Owl', 'Crow', 'Raven', 'Magpie', 'Pigeon', 'Dove', 'Sparrow', 'Robin', 'Blue Jay',
      'Cardinal', 'Finch', 'Canary', 'Parrot', 'Macaw', 'Cockatoo', 'Parakeet', 'Budgie', 'Flamingo', 'Penguin',
      'Ostrich', 'Emu', 'Kiwi', 'Peacock', 'Swan', 'Duck', 'Goose', 'Pelican', 'Seagull', 'Albatross', 'Puffin',
      'Stork', 'Heron', 'Crane', 'Toucan', 'Hummingbird', 'Woodpecker', 'Kingfisher', 'Turkey', 'Chicken', 'Rooster', 'Vulture', 'Condor', 'Swallow'
    ]
  },
  {
    id: 'sea',
    icon: '🐙',
    title: 'Sea Creatures',
    items: [
      'Shark', 'Whale', 'Dolphin', ['Orca', 'Killer Whale'], 'Octopus', 'Squid', 'Jellyfish', 'Starfish', 'Seahorse',
      'Crab', 'Lobster', 'Shrimp', 'Prawn', 'Clam', 'Oyster', 'Mussel', 'Scallop', 'Sea Urchin', 'Sea Turtle',
      'Stingray', 'Manta Ray', 'Eel', 'Clownfish', 'Tuna', 'Salmon', 'Cod', 'Swordfish', 'Barracuda', 'Pufferfish',
      'Anglerfish', 'Seal', 'Sea Lion', 'Walrus', 'Manatee', 'Narwhal', 'Beluga', 'Sea Otter', 'Coral', 'Barnacle', 'Anemone', 'Plankton', 'Krill'
    ]
  },
  {
    id: 'spices',
    icon: '🌶️',
    title: 'Herbs & Spices',
    items: [
      'Salt', 'Pepper', 'Black Pepper', 'Cinnamon', 'Nutmeg', 'Clove', 'Ginger', 'Turmeric', 'Cumin', 'Coriander',
      'Cilantro', 'Paprika', 'Cayenne', 'Chili Powder', 'Curry Powder', 'Cardamom', 'Saffron', 'Vanilla',
      'Basil', 'Oregano', 'Thyme', 'Rosemary', 'Sage', 'Parsley', 'Mint', 'Dill', 'Chives', 'Tarragon',
      'Bay Leaf', 'Fennel', 'Anise', 'Star Anise', 'Mustard', 'Garlic Powder', 'Onion Powder', 'Allspice',
      'Sumac', 'Fenugreek', 'Lemongrass', 'Lavender', 'Marjoram', 'Caraway', 'Poppy Seed', 'Sesame'
    ]
  },
  {
    id: 'shakespeare',
    icon: '🎭',
    title: 'Shakespeare Plays',
    items: [
      'Hamlet', 'Macbeth', 'Romeo and Juliet', 'Othello', 'King Lear', 'Julius Caesar', 'A Midsummer Night’s Dream',
      'The Tempest', 'Twelfth Night', 'The Merchant of Venice', 'Much Ado About Nothing', 'As You Like It',
      'The Taming of the Shrew', 'Richard III', 'Henry V', 'Henry IV', 'Antony and Cleopatra', 'The Winter’s Tale',
      'Measure for Measure', 'The Comedy of Errors', 'Coriolanus', 'Titus Andronicus', 'Richard II', 'Henry VIII',
      'The Merry Wives of Windsor', 'All’s Well That Ends Well', 'Love’s Labour’s Lost', 'Cymbeline', 'Pericles', 'Troilus and Cressida'
    ]
  },
  {
    id: 'painters',
    icon: '🎨',
    title: 'Famous Artists & Painters',
    items: [
      ['Leonardo da Vinci', 'Da Vinci', 'Leonardo'], ['Vincent van Gogh', 'Van Gogh'], ['Pablo Picasso', 'Picasso'],
      ['Claude Monet', 'Monet'], ['Michelangelo', 'Michelangelo Buonarroti'], ['Rembrandt', 'Rembrandt van Rijn'],
      ['Salvador Dali', 'Dali'], ['Frida Kahlo', 'Kahlo'], ['Andy Warhol', 'Warhol'], ['Johannes Vermeer', 'Vermeer'],
      ['Sandro Botticelli', 'Botticelli'], ['Raphael', 'Raffaello'], ['Edvard Munch', 'Munch'], ['Gustav Klimt', 'Klimt'],
      ['Henri Matisse', 'Matisse'], ['Paul Cezanne', 'Cezanne'], ['Pierre-Auguste Renoir', 'Renoir'], ['Edgar Degas', 'Degas'],
      ['Jackson Pollock', 'Pollock'], ['Georgia O’Keeffe', 'O Keeffe'], ['Caravaggio', 'Michelangelo Merisi'],
      ['Francisco Goya', 'Goya'], ['Diego Velazquez', 'Velazquez'], ['Wassily Kandinsky', 'Kandinsky'],
      ['Banksy', 'Banksy'], ['Jean-Michel Basquiat', 'Basquiat'], ['Norman Rockwell', 'Rockwell'], ['Keith Haring', 'Haring'], ['Bob Ross', 'Ross']
    ]
  },
  {
    id: 'rivers',
    icon: '🌊',
    title: 'Famous World Rivers',
    items: [
      'Nile', 'Amazon', 'Yangtze', 'Mississippi', 'Danube', 'Rhine', 'Thames', 'Seine', 'Volga', 'Ganges',
      'Mekong', 'Congo', 'Niger', 'Zambezi', 'Colorado', 'Rio Grande', 'Missouri', 'Yukon', 'Mackenzie',
      'Tigris', 'Euphrates', 'Indus', 'Yellow River', 'Murray', 'Darling', 'Loire', 'Tiber', 'Po', 'Elbe',
      'Don', 'Dnieper', 'Vistula', 'Daugava', 'Hudson', 'Potomac', 'Columbia', 'Orinoco', 'Parana', 'Jordan'
    ]
  },
  {
    id: 'cheeses',
    icon: '🧀',
    title: 'Types of Cheese',
    items: [
      'Cheddar', 'Mozzarella', 'Parmesan', 'Brie', 'Camembert', 'Gouda', 'Edam', 'Feta', 'Swiss', 'Emmental',
      'Gruyere', 'Roquefort', 'Gorgonzola', 'Stilton', 'Blue Cheese', 'Ricotta', 'Mascarpone', 'Cottage Cheese',
      'Cream Cheese', 'Goat Cheese', 'Chevre', 'Halloumi', 'Manchego', 'Provolone', 'Monterey Jack', 'Pepper Jack',
      'Colby', 'Havarti', 'Muenster', 'Pecorino', 'Burrata', 'Fontina', 'Asiago', 'Comte', 'Raclette', 'Paneer', 'American Cheese'
    ]
  },
  {
    id: 'gods',
    icon: '⚡',
    title: 'Greek & Roman Gods',
    items: [
      'Zeus', 'Jupiter', 'Hera', 'Juno', 'Poseidon', 'Neptune', 'Hades', 'Pluto', 'Athena', 'Minerva', 'Apollo',
      'Artemis', 'Diana', 'Ares', 'Mars', 'Aphrodite', 'Venus', 'Hephaestus', 'Vulcan', 'Hermes', 'Mercury',
      'Demeter', 'Ceres', 'Dionysus', 'Bacchus', 'Hestia', 'Vesta', 'Persephone', 'Eros', 'Cupid', 'Cronus',
      'Saturn', 'Helios', 'Nike', 'Pan', 'Janus', 'Nemesis', 'Hecate', 'Iris', 'Morpheus'
    ]
  },
  {
    id: 'breakfast',
    icon: '🥞',
    title: 'Breakfast Foods',
    items: [
      'Eggs', 'Scrambled Eggs', 'Fried Egg', 'Omelette', 'Bacon', 'Sausage', 'Pancakes', 'Waffles', 'French Toast',
      'Toast', 'Bagel', 'Croissant', 'Muffin', 'Donut', 'Cereal', 'Oatmeal', 'Porridge', 'Granola', 'Yogurt',
      'Hash Browns', 'Home Fries', 'Ham', 'Avocado Toast', 'Smoothie', 'Fruit Salad', 'Scone', 'Biscuits',
      'Grits', 'Crepes', 'Breakfast Burrito', 'Shakshuka', 'Baked Beans', 'Smoked Salmon', 'Cinnamon Roll', 'English Muffin'
    ]
  },
  {
    id: 'dances',
    icon: '💃',
    title: 'Styles of Dance',
    items: [
      'Ballet', 'Salsa', 'Tango', 'Waltz', 'Cha-Cha', 'Rumba', 'Samba', 'Jive', 'Foxtrot', 'Quickstep',
      'Swing', 'Lindy Hop', 'Charleston', 'Tap', 'Jazz', 'Hip Hop', 'Breakdancing', 'Contemporary', 'Modern',
      'Flamenco', 'Irish Step', 'Polka', 'Bachata', 'Merengue', 'Mambo', 'Twist', 'Disco', 'Belly Dance',
      'Bollywood', 'Hula', 'Capoeira', 'K-Pop', 'Line Dance', 'Square Dance', 'Ballroom', 'Moonwalk', 'Macarena', 'Vogue'
    ]
  },
  {
    id: 'languages',
    icon: '🗣️',
    title: 'Languages of the World',
    items: [
      'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Dutch', 'Russian', 'Polish', 'Ukrainian',
      'Czech', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Greek', 'Turkish', 'Arabic', 'Hebrew', 'Persian',
      'Hindi', 'Urdu', 'Bengali', 'Tamil', ['Chinese', 'Mandarin'], 'Cantonese', 'Japanese', 'Korean', 'Vietnamese',
      'Thai', 'Indonesian', 'Malay', 'Tagalog', 'Swahili', 'Latin', 'Hungarian', 'Romanian', 'Bulgarian', 'Croatian',
      'Serbian', 'Latvian', 'Lithuanian', 'Estonian', 'Icelandic', 'Irish', 'Welsh', 'Catalan', 'Basque', 'Afrikaans'
    ]
  },
  {
    id: 'scientists',
    icon: '🔬',
    title: 'Famous Scientists & Inventors',
    items: [
      ['Albert Einstein', 'Einstein'], ['Isaac Newton', 'Newton'], ['Marie Curie', 'Curie'], ['Charles Darwin', 'Darwin'],
      ['Nikola Tesla', 'Tesla'], ['Thomas Edison', 'Edison'], ['Galileo Galilei', 'Galileo'], ['Stephen Hawking', 'Hawking'],
      ['Alan Turing', 'Turing'], ['Ada Lovelace', 'Lovelace'], ['Alexander Graham Bell', 'Bell'], ['Louis Pasteur', 'Pasteur'],
      ['Rosalind Franklin', 'Franklin'], ['Benjamin Franklin', 'Ben Franklin'], ['Archimedes', 'Archimedes'],
      ['Johannes Kepler', 'Kepler'], ['Nicolaus Copernicus', 'Copernicus'], ['Michael Faraday', 'Faraday'],
      ['James Clerk Maxwell', 'Maxwell'], ['Richard Feynman', 'Feynman'], ['Carl Sagan', 'Sagan'], ['Jane Goodall', 'Goodall'],
      ['Katherine Johnson', 'Johnson'], ['Grace Hopper', 'Hopper'], ['Tim Berners-Lee', 'Berners-Lee'], ['Wright Brothers', 'Orville Wright', 'Wilbur Wright'],
      ['Gregor Mendel', 'Mendel'], ['Dmitri Mendeleev', 'Mendeleev'], ['Alexander Fleming', 'Fleming']
    ]
  },
  {
    id: 'tools',
    icon: '🔧',
    title: 'Tools in a Toolbox',
    items: [
      'Hammer', 'Screwdriver', 'Wrench', 'Spanner', 'Pliers', 'Saw', 'Handsaw', 'Drill', 'Tape Measure', 'Level',
      'Chisel', 'File', 'Rasp', 'Clamp', 'Vise', 'Utility Knife', 'Box Cutter', 'Allen Key', 'Hex Key', 'Socket Wrench',
      'Ratchet', 'Crowbar', 'Mallet', 'Sledgehammer', 'Hacksaw', 'Wire Stripper', 'Wire Cutter', 'Sandpaper',
      'Putty Knife', 'Trowel', 'Axe', 'Hatchet', 'Flashlight', 'Stud Finder', 'Soldering Iron', 'Glue Gun', 'Staple Gun', 'Multimeter'
    ]
  },
  {
    id: 'kitchen',
    icon: '🍳',
    title: 'Kitchen Items & Appliances',
    items: [
      'Knife', 'Fork', 'Spoon', 'Spatula', 'Whisk', 'Ladle', 'Tongs', 'Peeler', 'Grater', 'Colander', 'Strainer',
      'Cutting Board', 'Rolling Pin', 'Measuring Cup', 'Can Opener', 'Corkscrew', 'Frying Pan', 'Skillet', 'Saucepan',
      'Pot', 'Wok', 'Baking Sheet', 'Mixing Bowl', 'Toaster', 'Kettle', 'Microwave', 'Oven', 'Stove', 'Fridge',
      'Freezer', 'Blender', 'Food Processor', 'Mixer', 'Coffee Maker', 'Air Fryer', 'Slow Cooker', 'Dishwasher', 'Pressure Cooker', 'Thermometer'
    ]
  },
  {
    id: 'harrypotter',
    icon: '⚡',
    title: 'Harry Potter Characters',
    items: [
      ['Harry Potter', 'Harry'], ['Hermione Granger', 'Hermione'], ['Ron Weasley', 'Ron'], ['Albus Dumbledore', 'Dumbledore'],
      ['Severus Snape', 'Snape'], ['Lord Voldemort', 'Voldemort', 'Tom Riddle'], ['Rubeus Hagrid', 'Hagrid'],
      ['Draco Malfoy', 'Malfoy', 'Draco'], ['Sirius Black', 'Sirius'], ['Remus Lupin', 'Lupin'],
      ['Minerva McGonagall', 'McGonagall'], ['Neville Longbottom', 'Neville'], ['Luna Lovegood', 'Luna'],
      ['Ginny Weasley', 'Ginny'], ['Fred Weasley', 'Fred'], ['George Weasley', 'George'], ['Molly Weasley', 'Molly'],
      ['Arthur Weasley', 'Arthur'], ['Bellatrix Lestrange', 'Bellatrix'], ['Dobby', 'Dobby'], ['Hedwig', 'Hedwig'],
      ['Cedric Diggory', 'Cedric'], ['Cho Chang', 'Cho'], ['Dolores Umbridge', 'Umbridge'], ['Mad-Eye Moody', 'Moody'],
      ['Lucius Malfoy', 'Lucius'], ['Peter Pettigrew', 'Wormtail'], ['Newt Scamander', 'Newt'], ['Nymphadora Tonks', 'Tonks'],
      ['Horace Slughorn', 'Slughorn'], ['Argus Filch', 'Filch'], ['Gilderoy Lockhart', 'Lockhart']
    ]
  }
];
