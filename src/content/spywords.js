// Odd One Out words. Everyone sees the category; everyone except the spy sees the word.
// Words should be well known, and different enough inside a category that clues mean something.

export const SPY_WORDS = [
  { cat: 'Food', icon: '🍕', words: ['Pizza', 'Sushi', 'Pancakes', 'Burger', 'Spaghetti', 'Tacos', 'Ice cream', 'Popcorn', 'Soup', 'Chocolate', 'Cheese', 'Salad'] },
  { cat: 'Animals', icon: '🦁', words: ['Penguin', 'Giraffe', 'Shark', 'Kangaroo', 'Owl', 'Snake', 'Elephant', 'Octopus', 'Panda', 'Camel', 'Frog', 'Bee'] },
  { cat: 'Places', icon: '🏙️', words: ['Beach', 'Airport', 'Hospital', 'Library', 'Cinema', 'Zoo', 'Gym', 'Supermarket', 'School', 'Castle', 'Campsite', 'Museum'] },
  { cat: 'Jobs', icon: '💼', words: ['Pilot', 'Chef', 'Dentist', 'Firefighter', 'Teacher', 'Astronaut', 'Farmer', 'Plumber', 'Magician', 'Police officer', 'Hairdresser', 'Lifeguard'] },
  { cat: 'Sports', icon: '⚽', words: ['Football', 'Tennis', 'Swimming', 'Skiing', 'Boxing', 'Golf', 'Basketball', 'Surfing', 'Cycling', 'Bowling', 'Darts', 'Ice hockey'] },
  { cat: 'At home', icon: '🏠', words: ['Fridge', 'Sofa', 'Toaster', 'Bathtub', 'Mirror', 'Washing machine', 'Pillow', 'Lamp', 'Vacuum cleaner', 'Doorbell', 'Curtains', 'Kettle'] },
  { cat: 'Holidays and parties', icon: '🎉', words: ['Christmas', 'Halloween', 'Birthday', 'Wedding', 'New Year', 'Easter', 'Graduation', 'Valentine\'s Day', 'Sleepover', 'Barbecue'] },
  { cat: 'Transport', icon: '🚗', words: ['Bicycle', 'Helicopter', 'Submarine', 'Train', 'Skateboard', 'Taxi', 'Hot air balloon', 'Tractor', 'Rocket', 'Cruise ship', 'Scooter', 'Tram'] },
  { cat: 'Things in a bag', icon: '🎒', words: ['Phone charger', 'Umbrella', 'Sunglasses', 'Wallet', 'Keys', 'Chewing gum', 'Headphones', 'Water bottle', 'Lip balm', 'Tissues'] },
  { cat: 'Weather and nature', icon: '🌦️', words: ['Rainbow', 'Thunderstorm', 'Snowman', 'Volcano', 'Waterfall', 'Desert', 'Fog', 'Tornado', 'Sunset', 'Glacier'] },
  { cat: 'Fantasy', icon: '🧙', words: ['Dragon', 'Unicorn', 'Wizard', 'Vampire', 'Mermaid', 'Ghost', 'Zombie', 'Fairy', 'Troll', 'Robot', 'Alien', 'Pirate'] },
  { cat: 'Music', icon: '🎵', words: ['Guitar', 'Drums', 'Piano', 'Violin', 'Trumpet', 'Karaoke', 'DJ', 'Choir', 'Harmonica', 'Concert'] },
  { cat: 'Clothes', icon: '👕', words: ['Pyjamas', 'Raincoat', 'Flip-flops', 'Tuxedo', 'Hoodie', 'Swimsuit', 'Scarf', 'Wedding dress', 'Cowboy boots', 'Onesie'] },
  { cat: 'Drinks', icon: '🥤', words: ['Coffee', 'Hot chocolate', 'Lemonade', 'Milkshake', 'Orange juice', 'Tea', 'Smoothie', 'Cola', 'Water', 'Bubble tea'] },
  { cat: 'Hobbies', icon: '🎨', words: ['Painting', 'Gardening', 'Fishing', 'Knitting', 'Gaming', 'Baking', 'Photography', 'Camping', 'Dancing', 'Reading', 'Yoga', 'Chess'] },
  { cat: 'Fruit and veg', icon: '🍓', words: ['Banana', 'Pineapple', 'Watermelon', 'Carrot', 'Broccoli', 'Avocado', 'Lemon', 'Coconut', 'Onion', 'Strawberry', 'Potato', 'Mushroom'] },
  { cat: 'Sea life', icon: '🐙', words: ['Dolphin', 'Jellyfish', 'Crab', 'Whale', 'Seahorse', 'Starfish', 'Turtle', 'Lobster', 'Clownfish', 'Seal', 'Squid', 'Coral'] },
  { cat: 'In the kitchen', icon: '🍳', words: ['Frying pan', 'Microwave', 'Oven glove', 'Blender', 'Rolling pin', 'Cheese grater', 'Chopsticks', 'Dishwasher', 'Corkscrew', 'Whisk'] },
  { cat: 'School', icon: '🏫', words: ['Homework', 'Exam', 'Lunch box', 'Playground', 'Calculator', 'School bus', 'Detention', 'Backpack', 'Whiteboard', 'Sports day'] },
  { cat: 'Toys and games', icon: '🧸', words: ['LEGO', 'Yo-yo', 'Jigsaw puzzle', 'Teddy bear', 'Kite', "Rubik's Cube", 'Monopoly', 'Water pistol', 'Frisbee', 'Trampoline', 'Marbles', 'Dominoes'] },
  { cat: 'Body', icon: '🦵', words: ['Elbow', 'Eyebrow', 'Tongue', 'Knee', 'Belly button', 'Thumb', 'Ear', 'Nose', 'Toe', 'Hair', 'Teeth', 'Shoulder'] },
  { cat: 'Shops and buildings', icon: '🏪', words: ['Bakery', 'Bank', 'Post office', 'Petrol station', 'Hotel', 'Lighthouse', 'Church', 'Prison', 'Stadium', 'Pharmacy', 'Fire station', 'Skyscraper'] },
  { cat: 'Tech', icon: '📱', words: ['Laptop', 'Smartwatch', 'Selfie stick', 'Printer', 'Game console', 'Drone', 'Webcam', 'Power bank', 'Remote control', 'Headset', 'Robot vacuum', 'Wi-Fi router'] },
  { cat: 'Outdoors', icon: '🏕️', words: ['Tent', 'Campfire', 'Hiking boots', 'Compass', 'Sleeping bag', 'Picnic', 'Treehouse', 'Fishing rod', 'Map', 'Torch', 'Canoe', 'Binoculars'] },
  { cat: 'Party night', icon: '🪩', words: ['Disco ball', 'Balloons', 'Pizza delivery', 'Cake', 'Fancy dress', 'Fireworks', 'Confetti', 'Playlist', 'Party hat', 'Board game', 'Karaoke machine', 'Photo booth'] }
];
