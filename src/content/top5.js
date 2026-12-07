// Top 5 lists: `top` is the real top five (#1 first), `w` are five fakes (near misses where possible).
// order: false = a set with no ranking (shown all at once at the reveal).
// Stick to facts that don't change from year to year.

export const TOP5 = [
  { id: 'area', icon: '🗺️', q: 'The 5 biggest countries by area', top: ['Russia', 'Canada', 'United States', 'China', 'Brazil'], w: ['Australia', 'India', 'Argentina', 'Kazakhstan', 'Algeria'] },
  { id: 'people', icon: '👥', q: 'The 5 countries with the most people', top: ['India', 'China', 'United States', 'Indonesia', 'Pakistan'], w: ['Nigeria', 'Brazil', 'Bangladesh', 'Russia', 'Mexico'] },
  { id: 'planets', icon: '🪐', q: 'The 5 biggest planets in our solar system', top: ['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Earth'], w: ['Venus', 'Mars', 'Mercury', 'Pluto', 'Ganymede'] },
  { id: 'sunorder', icon: '☀️', q: 'The 5 planets closest to the Sun', top: ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter'], w: ['Saturn', 'Uranus', 'Neptune', 'Pluto', 'The Moon'] },
  { id: 'peaks', icon: '🏔️', q: 'The 5 highest mountains on Earth', top: ['Mount Everest', 'K2', 'Kangchenjunga', 'Lhotse', 'Makalu'], w: ['Cho Oyu', 'Dhaulagiri', 'Mont Blanc', 'Kilimanjaro', 'Denali'] },
  { id: 'rivers', icon: '🌊', q: 'The 5 longest rivers in the world', top: ['Nile', 'Amazon', 'Yangtze', 'Mississippi–Missouri', 'Yenisei'], w: ['Congo', 'Mekong', 'Danube', 'Ganges', 'Volga'] },
  { id: 'states', icon: '🦅', q: 'The 5 biggest US states by area', top: ['Alaska', 'Texas', 'California', 'Montana', 'New Mexico'], w: ['Arizona', 'Nevada', 'Colorado', 'Florida', 'New York'] },
  { id: 'hp', icon: '⚡', q: 'The first 5 Harry Potter books', top: ['The Philosopher\'s Stone', 'The Chamber of Secrets', 'The Prisoner of Azkaban', 'The Goblet of Fire', 'The Order of the Phoenix'], w: ['The Half-Blood Prince', 'The Deathly Hallows', 'The Cursed Child', 'Fantastic Beasts', 'The Tales of Beedle the Bard'] },
  { id: 'elements', icon: '⚗️', q: 'The first 5 elements of the periodic table', top: ['Hydrogen', 'Helium', 'Lithium', 'Beryllium', 'Boron'], w: ['Carbon', 'Nitrogen', 'Oxygen', 'Neon', 'Sodium'] },
  { id: 'uscities', icon: '🏙️', q: 'The 5 US cities with the most people', top: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix'], w: ['Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'Miami'] },
  { id: 'euarea', icon: '🗺️', q: 'The 5 biggest EU countries by area', top: ['France', 'Spain', 'Sweden', 'Germany', 'Finland'], w: ['Poland', 'Italy', 'Romania', 'Greece', 'Portugal'] },
  { id: 'slams', icon: '🎾', q: 'The 5 men with the most Grand Slam singles titles', top: ['Novak Djokovic', 'Rafael Nadal', 'Roger Federer', 'Pete Sampras', 'Roy Emerson'], w: ['Björn Borg', 'Rod Laver', 'Andre Agassi', 'Andy Murray', 'John McEnroe'] },
  { id: 'towers', icon: '🏢', q: 'The 5 tallest buildings in the world', top: ['Burj Khalifa', 'Merdeka 118', 'Shanghai Tower', 'Makkah Royal Clock Tower', 'Ping An Finance Center'], w: ['Lotte World Tower', 'One World Trade Center', 'Taipei 101', 'Petronas Towers', 'Empire State Building'] },
  { id: 'moons', icon: '🌙', q: 'The 5 biggest moons in the solar system', top: ['Ganymede', 'Titan', 'Callisto', 'Io', 'The Moon'], w: ['Europa', 'Triton', 'Titania', 'Rhea', 'Phobos'] },
  { id: 'deserts', icon: '🏜️', q: 'The 5 biggest deserts (the cold polar ones count!)', top: ['Antarctic', 'Arctic', 'Sahara', 'Arabian', 'Gobi'], w: ['Kalahari', 'Atacama', 'Mojave', 'Thar', 'Namib'] },
  { id: 'tiny', icon: '🔍', q: 'The 5 smallest countries in the world', top: ['Vatican City', 'Monaco', 'Nauru', 'Tuvalu', 'San Marino'], w: ['Liechtenstein', 'Marshall Islands', 'Malta', 'Maldives', 'Luxembourg'] },
  { id: 'islands', icon: '🏝️', q: 'The 5 biggest islands (Australia is a continent!)', top: ['Greenland', 'New Guinea', 'Borneo', 'Madagascar', 'Baffin Island'], w: ['Sumatra', 'Honshu', 'Great Britain', 'Iceland', 'Cuba'] },
  { id: 'presidents', icon: '🎩', q: 'The first 5 presidents of the United States', top: ['George Washington', 'John Adams', 'Thomas Jefferson', 'James Madison', 'James Monroe'], w: ['John Quincy Adams', 'Andrew Jackson', 'Abraham Lincoln', 'Benjamin Franklin', 'Alexander Hamilton'] },
  { id: 'eupeople', icon: '👥', q: 'The 5 EU countries with the most people', top: ['Germany', 'France', 'Italy', 'Spain', 'Poland'], w: ['Romania', 'Netherlands', 'Belgium', 'Greece', 'Sweden'] },
  { id: 'crust', icon: '🪨', q: "The 5 most common elements in Earth's crust", top: ['Oxygen', 'Silicon', 'Aluminium', 'Iron', 'Calcium'], w: ['Carbon', 'Hydrogen', 'Gold', 'Nitrogen', 'Copper'] },
  { id: 'air', icon: '💨', q: 'The 5 most common gases in dry air', top: ['Nitrogen', 'Oxygen', 'Argon', 'Carbon dioxide', 'Neon'], w: ['Hydrogen', 'Ozone', 'Methane', 'Chlorine', 'Steam'] },
  { id: 'africa', icon: '🌍', q: 'The 5 biggest countries in Africa by area', top: ['Algeria', 'DR Congo', 'Sudan', 'Libya', 'Chad'], w: ['Niger', 'Angola', 'Mali', 'South Africa', 'Egypt'] },
  { id: 'samerica', icon: '🌎', q: 'The 5 biggest countries in South America by area', top: ['Brazil', 'Argentina', 'Peru', 'Colombia', 'Bolivia'], w: ['Venezuela', 'Chile', 'Paraguay', 'Ecuador', 'Uruguay'] },
  { id: 'pokedex', icon: '📕', q: 'The first 5 Pokémon in the Pokédex', top: ['Bulbasaur', 'Ivysaur', 'Venusaur', 'Charmander', 'Charmeleon'], w: ['Charizard', 'Squirtle', 'Pikachu', 'Mew', 'Eevee'] },
  { id: 'stars', icon: '✨', q: 'The 5 brightest stars in the night sky', top: ['Sirius', 'Canopus', 'Alpha Centauri', 'Arcturus', 'Vega'], w: ['Polaris', 'Betelgeuse', 'Procyon', 'Rigel', 'Capella'] },
  { id: 'lakes', icon: '🛶', q: 'The 5 Great Lakes, biggest first', top: ['Superior', 'Huron', 'Michigan', 'Erie', 'Ontario'], w: ['Lake Champlain', 'Great Salt Lake', 'Lake Winnipeg', 'Lake Tahoe', 'Lake Okeechobee'] },
  { id: 'spice', icon: '🌶️', q: 'The 5 Spice Girls', order: false, top: ['Scary Spice', 'Sporty Spice', 'Baby Spice', 'Ginger Spice', 'Posh Spice'], w: ['Sweet Spice', 'Funky Spice', 'Cool Spice', 'Crazy Spice', 'Party Spice'] },
  { id: 'rings', icon: '⭕', q: 'The 5 colours of the Olympic rings', order: false, top: ['Blue', 'Yellow', 'Black', 'Green', 'Red'], w: ['White', 'Orange', 'Purple', 'Pink', 'Silver'] },
  { id: 'nordic', icon: '🧊', q: 'The 5 Nordic countries', order: false, top: ['Denmark', 'Finland', 'Iceland', 'Norway', 'Sweden'], w: ['Estonia', 'Netherlands', 'Scotland', 'Latvia', 'Lithuania'] },
  { id: 'boroughs', icon: '🗽', q: 'The 5 boroughs of New York City', order: false, top: ['Manhattan', 'Brooklyn', 'Queens', 'The Bronx', 'Staten Island'], w: ['Harlem', 'Hoboken', 'Long Island', 'Jersey City', 'Yonkers'] },
  { id: 'senses', icon: '👃', q: 'The 5 classic human senses', order: false, top: ['Sight', 'Hearing', 'Smell', 'Taste', 'Touch'], w: ['Balance', 'Memory', 'Instinct', 'Humour', 'Rhythm'] },
  { id: 'oceans', icon: '🐋', q: 'The 5 oceans of the world, biggest first', top: ['Pacific', 'Atlantic', 'Indian', 'Southern', 'Arctic'], w: ['Mediterranean', 'Caribbean', 'North Sea', 'Baltic', 'Red Sea'] }
];

export const top5ById = (id) => TOP5.find((x) => x.id === id) || null;
