// Everything Lewis, the presenter, can say. Cheesy on purpose.
// Lines are turned into audio files ahead of time (tools/voice), so every line must be
// fixed text: {team} lines are made once per team name, there are no player names.
// After changing lines or questions, run the voice generator again (see tools/voice/README.md).

import { TEAMS } from '../lib/room.js';
import { CATEGORIES } from './trivia.js';
import { NUMERIC } from './numeric.js';
import { FINALS } from './finals.js';
import { FAKEOUT } from './fakeout.js';
import { PLACES } from './places.js';
import { CLOSEST } from './closest.js';
import { PROMPTS } from './whowrote.js';
import { HOT_TAKES } from './hottakes.js';
import { LADDER } from './ladder.js';
import { TOP5 } from './top5.js';
import { HILO } from './hilo.js';

export const LINES = {
  // ---------- lobby / start ----------
  lobbyFirst: [
    "Ooh, our first contestant! Make yourself at home.",
    "A contestant! Brilliant. The show can begin. Well, almost.",
    "Hello, hello! Somebody's keen. I like that."
  ],
  lobbyJoin: [
    "Another challenger enters the pit!",
    "Welcome aboard! Mind the gap.",
    "Ooh, fresh competition!",
    "The more the merrier. And the louder.",
    "Another contestant! Lovely stuff."
  ],
  teamDraw: [
    "Team time! Look at you lot. What a handsome bunch. Mostly.",
    "Right, teams! Say cheese for the team photo. Lovely. Framed forever.",
    "Here are your teams! Get to know your teammates. Briefly. We have trivia to do."
  ],
  welcome: [
    "Good evening, and welcome to Party Pit! Where friendships go to be tested. Lovingly.",
    "Hello, hello, hello! Welcome to Party Pit! I'm your host, Lewis, and I've been polished for the occasion.",
    "Ladies and gentlemen, and that one friend who always argues with the answers. Welcome to Party Pit!",
    "Welcome to Party Pit! Phones out, thinking caps on, biscuits within reach.",
    "It's showtime! Welcome to Party Pit, the only show where showing off is finally a good thing!"
  ],
  intro_board: [
    "This is Brain Board! Pick a tile, buzz in first, and don't embarrass yourselves.",
    "Brain Board, everybody! Fastest finger wins. Wrong answers cost you, so think. A bit."
  ],
  intro_wedge: [
    "Wedge Rush! Spin the wheel, answer fast, and fill your pie. Mmm, pie.",
    "It's Wedge Rush! Everyone answers at once. First to fill their pie wins!"
  ],
  intro_fakeout: [
    "Fake Out! Write a convincing lie, then spot the truth. Your mum would be so proud.",
    "It's Fake Out! The game where lying is not only allowed, it's encouraged!"
  ],
  intro_doodle: [
    "Doodle Dash! One of you draws, the rest of you guess. Artistic talent entirely optional.",
    "It's Doodle Dash! Grab your phones. Picasso would be terrified. Or confused."
  ],
  intro_pindrop: [
    "Pin Drop! Look at the photo and stick a pin where you think it is. Geography teachers, this is your moment.",
    "It's Pin Drop! Where in the world are we? Drop your pin and find out!"
  ],
  intro_closest: [
    "This is Closest Call! Guess the number. Closest guess wins the points.",
    "Closest Call! You don't have to know the answer. Just be closer than your mates."
  ],
  intro_timeline: [
    "This is Timeline! Put the events in order, oldest first. Fast and right wins big.",
    "Timeline! Which came first? Sort it out, quick as you can."
  ],
  intro_whowrote: [
    "This is Who Wrote That! Answer a fun question, then guess who wrote what.",
    "Who Wrote That! How well do you really know your friends? Let's find out."
  ],
  intro_oddone: [
    "This is Odd One Out! Everyone gets a secret word, except the spy. Find the spy!",
    "Odd One Out! One of you is a spy. Give clues, then vote them out."
  ],
  intro_scribble: [
    "This is Scribble Chain! Write it, draw it, guess it, pass it on. Chaos guaranteed.",
    "Scribble Chain! Like the telephone game, but with terrible drawings."
  ],
  intro_sketch: [
    "This is Memory Sketch! Look at the drawing, then draw it from memory.",
    "Memory Sketch! A quick look, then copy it. The closer the better."
  ],
  intro_hottake: [
    "Hot Take! Rate how much you agree, then guess what everyone else thinks. Friendships may wobble.",
    "It's Hot Take! Spicy opinions, secret ratings, and nowhere to hide."
  ],
  intro_peek: [
    "Pixel Peek! A photo, zoomed right in. Buzz in the moment you know what it is.",
    "It's Pixel Peek! The sooner you buzz, the more you score. Squint, everybody!"
  ],
  intro_hum: [
    "Hum Hunt! I'll play a famous tune, you buzz in and name it. I've been practising.",
    "It's Hum Hunt! Ears open, buzzers ready. And no humming along, it's distracting."
  ],
  intro_mix: [
    "Party Mix! A little bit of every game, one after another. Something for everyone!",
    "It's Party Mix! Trivia, drawing, bluffing, the lot. And whoever's losing picks what comes next!"
  ],
  intro_ladder: [
    "Clue Ladder! The clues get easier as we go, but the points get smaller. How brave are you feeling?",
    "It's Clue Ladder! Lock in early for big points, or wait and play it safe. Your choice!"
  ],
  intro_top5: [
    "Top Five! Five of the answers are in the list, and five are fakes. Talk it over!",
    "It's Top Five! Pick the five that belong. Don't get fooled by the impostors."
  ],
  intro_hilo: [
    "Higher or Lower! Two things, one question. Which is more? Quick now!",
    "It's Higher or Lower! Fast fingers, sharp brains, and keep that streak going!"
  ],
  intro_showdown: [
    "Welcome to the Showdown! Spin the wheel, place your bets, and the top two meet in the final!",
    "It's Showdown time! Bet big, answer right, and fight your way to the final face-off!"
  ],
  intro_jokes: [
    "Inside Jokes! Tonight's questions were written by you lot. I take no responsibility.",
    "It's Inside Jokes! Your questions, your answers. I have no idea what any of this means."
  ],
  intro_know: [
    "Who Knows Who! Answer a few questions about yourself, then let's see who really knows you.",
    "It's Who Knows Who! Time to find out who your real friends are. No pressure."
  ],
  intro_reflex: [
    "This is Reflex Rumble! Quick little challenges. Fingers at the ready!",
    "Reflex Rumble! Tap, mash and shake your way to glory."
  ],
  intro_blackjack: [
    "Blackjack! Get close to twenty-one without going over, and beat Ace, our robot dealer.",
    "It's Blackjack! Place your bets. Ace the robot is feeling lucky tonight."
  ],
  intro_emoji: [
    "Emoji Charades! No words, no drawings, just emojis. Time to prove your texting degree paid off!",
    "It's Emoji Charades! Build clues with up to six emojis while everyone races to guess."
  ],
  intro_caption: [
    "Caption Clash! Write your funniest caption for the photo, then go head to head for the votes!",
    "It's Caption Clash! Holiday snaps, dramatic scenes, and ruthless one-on-one comedy battles."
  ],
  intro_buckets: [
    "Two Buckets! Two choices, one quick decision. Keep your streak alive!",
    "It's Two Buckets! Real or fake, IKEA or Swedish town? Sort fast before the clock runs out!"
  ],
  intro_auction: [
    "Bid and Name! Bid how many you can name, then prove you weren't bluffing!",
    "It's Bid and Name! Talk big in the auction, deliver under pressure, or hand points to your rivals!"
  ],

  // ---------- Brain Board ----------
  pick: [
    "Pick a tile, any tile!",
    "Your turn to choose. Choose wisely.",
    "What'll it be? The board is yours.",
    "Go on then, pick something. I'm on the edge of my seat."
  ],
  pickTeam: [
    "{team}, the board is yours!",
    "Over to you, {team}. Pick a tile!",
    "{team}, what are we feeling?"
  ],
  buzz: [
    "We have a buzz!",
    "Quick on the button!",
    "Ooh, somebody's confident!",
    "Speedy fingers!",
    "Buzz! Let's hear it!"
  ],
  buzzTeam: [
    "{team} buzz in!",
    "It's the {team}!",
    "{team}, quick as a flash!"
  ],
  wrong: [
    "Ooh, no. So close. Well, not that close.",
    "Nope! But I admire the confidence.",
    "Wrong! But you said it so beautifully.",
    "Oh no. Oh no no no. That's a no.",
    "Incorrect! Your brain called. It wants a refund.",
    "Not quite! Points for style, though. Not actual points.",
    "Ouch. That one's going in the blooper reel."
  ],
  correct: [
    "Correct! You absolute genius.",
    "That's right! Somebody give that brain a gold star.",
    "Yes! Big brain energy!",
    "Correct! Cooking with gas now!",
    "Spot on! Your mum would be proud.",
    "Ding ding ding! Brilliant!"
  ],
  correctTeam: [
    "Correct! Well done, {team}!",
    "That's right! The {team} are on fire!",
    "Spot on, {team}! Lovely stuff."
  ],
  nobody: [
    "Nobody got it? Shocking. Absolutely shocking.",
    "Well, that went well. The answer's on the screen.",
    "Not a single correct answer. I'm not angry, I'm just disappointed.",
    "Oh dear, oh dear. Let's never speak of this again."
  ],
  timeUp: [
    "Time's up! Too scared to buzz?",
    "Crickets! Not one brave soul.",
    "Nobody buzzed! I'll pretend that was a tactical decision.",
    "Silence! The answer's on the screen. Write it down."
  ],
  finalBet: [
    "It's the final round! Place your bets. Go big, or go home. Well, you're probably already home.",
    "Final round! This is where legends are made. And friendships are tested. Place your bets!",
    "Here we go, the final question! How much do you trust that brain of yours? Place your bets!"
  ],
  finalReveal: [
    "Let's see who's a genius, and who's just gambled it all away.",
    "Moment of truth! Drum roll, please.",
    "Right, let's reveal those answers. I can hardly look."
  ],

  // ---------- Wedge Rush ----------
  spin: [
    "Round and round she goes!",
    "Spin that wheel!",
    "Where she stops, nobody knows!",
    "Wheee! Sorry. I love this bit."
  ],
  numeric: [
    "Closest number wins!",
    "This one's a number. Closest guess takes it!"
  ],
  wedgeWin: [
    "That's a wedge! Pie is getting fuller.",
    "Wedge grabbed! Lovely.",
    "Another slice of pie! Delicious.",
    "Wedge! Somebody's hungry."
  ],
  wedgeWinTeam: [
    "{team} grab the wedge!",
    "That wedge goes to the {team}!"
  ],
  wedgeNone: [
    "No wedge this time! The pie remains hungry.",
    "Nobody gets the wedge. Tragic.",
    "No pie for anyone. Back to the wheel!"
  ],

  // ---------- Fake Out ----------
  lie: [
    "Now write a fake answer. Make it convincing!",
    "Time to lie through your teeth! Write something believable.",
    "Write a fake answer. Fool your friends. It's fine, it's a game.",
    "Get those lies in! The sneakier, the better."
  ],
  fakePick: [
    "Now, which one's the truth? Choose carefully!",
    "Find the real answer. Trust no one!",
    "Somewhere in there is the truth. Good luck!",
    "Pick the truth. Don't get fooled!"
  ],
  truth: [
    "And that's the truth!",
    "That's the real answer! Weird, isn't it?",
    "Believe it or not, that one's true!",
    "The truth! Stranger than fiction."
  ],
  fooled: [
    "Fooled you! That was a lie!",
    "Ha! Somebody made that up!",
    "Bamboozled! Totally fake!",
    "That's a lie! Shame on you. Well done, though.",
    "Hoodwinked! What a beautiful lie."
  ],

  // ---------- Doodle Dash ----------
  doodleChoose: [
    "Our artist is choosing a word. No peeking!",
    "Artist, pick your word. Everyone else, look away. Well, you can look at the telly.",
    "A new artist steps up! Choose a word."
  ],
  doodleGo: [
    "Start drawing! Everyone else, start guessing!",
    "Pens at the ready. Go!",
    "Let's see what we've got. Draw!",
    "Off you go! Draw like nobody's watching. Everybody's watching."
  ],
  doodleGot: [
    "Somebody got it!",
    "Ooh, we have a winner!",
    "Got it! Clever clogs."
  ],
  doodleNobody: [
    "Nobody got it! Was it modern art?",
    "No one guessed it. Our artist is clearly ahead of their time.",
    "Not a single guess! I blame the artist. Lovingly."
  ],
  doodleReveal: [
    "Well drawn! Sort of.",
    "A masterpiece! Hang it in a gallery. A small one.",
    "Lovely! Let's see the next one."
  ],

  // ---------- Pin Drop ----------
  pinGo: [
    "Where in the world is this? Drop your pin!",
    "Take a good look. Where are we?",
    "Ooh, I know this one. I'm not telling. Drop your pins!",
    "Get your pins out. Where on Earth is this?"
  ],
  pinDouble: [
    "Last photo, and it's worth double points! Pin carefully!",
    "Final photo! Double points! Concentrate!"
  ],
  pinBullseye: [
    "Bullseye! Spot on!",
    "Bang on the money! Bullseye!",
    "Bullseye! Have you been there?"
  ],
  pinReveal: [
    "Let's see how close you got.",
    "Here's where it really is!",
    "And the pins are in. Let's have a look."
  ],

  // ---------- any mode ----------
  // ---------- Closest Call ----------
  closeGo: [
    "Type your best guess. Closest wins!",
    "Numbers on your phones, please. Close counts here!",
    "No need to be right. Just be less wrong than everyone else."
  ],
  closeDouble: [
    "Last one, and it counts double! Guess wisely.",
    "Final question, double points! This is where legends are made."
  ],
  closeSpot: [
    "Spot on! Are you a calculator in disguise?",
    "Bang on the money! I'm genuinely impressed. And slightly scared."
  ],
  closeReveal: [
    "Let's see who got closest!",
    "And the real answer is...",
    "Right, line them up. Who's nearest?"
  ],

  // ---------- Timeline ----------
  lineGo: [
    "Put them in order, oldest first!",
    "History time! Which came first?",
    "Sort them out, from long ago to not so long ago."
  ],
  linePerfect: [
    "A perfect timeline! Somebody paid attention in history class.",
    "Flawless! You must own a time machine."
  ],
  lineReveal: [
    "Let's see the real order!",
    "And here's how history actually went...",
    "Drumroll for the history books!"
  ],

  // ---------- Who Wrote That? ----------
  whoWrite: [
    "Write your answer! Be honest. Or don't. I won't tell.",
    "Answers on your phones, please. Disguise your style if you're sneaky!",
    "Time to write! Remember, your friends are watching. Well, guessing."
  ],
  whoGuess: [
    "Who wrote that? Look around the room. Somebody's blushing.",
    "Hmm, who would write something like that?",
    "Whose answer is this? Choose wisely!"
  ],
  whoRight: [
    "Rumbled! You know your friends too well.",
    "Caught red handed!",
    "No secrets in this room, apparently."
  ],
  whoFooled: [
    "Nobody guessed it! What a master of disguise.",
    "Fooled the lot of you! Bravo, you sneaky thing."
  ],

  // ---------- Odd One Out ----------
  oddClue: [
    "There's a spy among us! Everyone else, give a clue. One word. Not too obvious!",
    "One of you doesn't know the word. Type your clue, and act natural.",
    "Shh! The spy is listening. One word clues, please."
  ],
  oddVote: [
    "Right, who's the spy? Vote now!",
    "Look at those clues. Somebody's bluffing. Who is it?",
    "Point the finger! Who's the odd one out?"
  ],
  oddCaught: [
    "Caught you! But wait, the spy gets one guess at the word.",
    "Gotcha, spy! Now, can you guess the secret word?"
  ],
  oddEscaped: [
    "The spy got away! Nobody suspected a thing.",
    "Wrong person! The real spy is having a lovely evening.",
    "Sneaky, sneaky! The spy escapes!"
  ],
  oddWin: [
    "Spy caught! Well done, detectives.",
    "Justice is served! Points for the honest folk."
  ],
  oddStole: [
    "Caught, but they guessed the word! Cheeky!",
    "The spy knew it all along! Well played."
  ],

  // ---------- Scribble Chain ----------
  scWrite: [
    "Write something silly for the next person to draw!",
    "Prompts, please! The sillier the better.",
    "Write a little idea. Your friends will ruin it beautifully."
  ],
  scDraw: [
    "Now draw what you got! No letters, no cheating.",
    "Artists, it's your moment. Draw!",
    "Draw it! It doesn't have to be good. It really doesn't."
  ],
  scDesc: [
    "What on earth is that? Describe the drawing!",
    "Look at that masterpiece. What is it?",
    "Guess the drawing! Be kind. Or honest."
  ],
  scShow: [
    "Let's see how that chain turned out!",
    "Here comes the chain! Brace yourselves.",
    "Watch carefully. This is where it all goes wrong."
  ],
  scVote: [
    "Vote for your favorite step!",
    "Which bit was the best? Vote now!"
  ],

  // ---------- Memory Sketch ----------
  memLook: [
    "Look closely! You'll draw it from memory.",
    "Eyes on the screen! Remember every line.",
    "Memorise this! It won't stay long."
  ],
  memDraw: [
    "Now draw it from memory! Go!",
    "Gone! Draw what you remember.",
    "Pens out! How good is your memory?"
  ],
  memGreat: [
    "Wow, a photographic memory!",
    "Brilliant copies! I'm impressed."
  ],
  memReveal: [
    "Let's compare! Hmm. Interesting choices.",
    "Here are your drawings. Some of them are... art.",
    "And how close did you get?"
  ],

  // ---------- Reflex Rumble ----------
  reflex_green: [
    "Wait for green, then tap! Too early and you're out.",
    "Fingers ready! Tap the moment it turns green."
  ],
  reflex_mash: [
    "Mash that button! As fast as you can!",
    "Tapping time! Go wild!"
  ],
  reflex_stop5: [
    "Stop the clock at exactly five seconds. Count in your head!",
    "Five seconds. No peeking at the clock!"
  ],
  reflex_shake: [
    "Shake your phone! Hold on tight!",
    "Shake it like you mean it! Not too hard."
  ],
  reflexWin: [
    "Lightning fast!",
    "What reflexes! Are you even human?",
    "And we have a winner!"
  ],
  bjBet: [
    "Place your bets, everyone!",
    "How brave are we feeling? Place your bets."
  ],
  bjDealerBust: [
    "Ace has gone bust! Everyone still standing wins.",
    "Oh dear, the robot is bust. Pay up, Ace!"
  ],
  bjDealerWin: [
    "Ace wins this one. Beep boop.",
    "The house wins! The robot looks very smug."
  ],

  drumroll: [
    "Drum roll, please!",
    "And the winner is...",
    "The moment of truth! Drum roll!"
  ],
  mixPick_closest: ["Next up, Closest Call! Get your guessing hats on."],
  mixPick_timeline: ["Next up, Timeline! Put history in order."],
  mixPick_pindrop: ["Next up, Pin Drop! Where in the world are we?"],
  mixPick_reflex: ["Next up, Reflex Rumble! Fingers ready!"],
  mixPick_sketch: ["Next up, Memory Sketch! Eyes on the screen."],
  mixPick_oddone: ["Next up, Odd One Out! Somebody's a spy."],
  mixPick_wedge: ["Next up, Wedge Rush! Spin that wheel."],
  mixPick_board: ["Next up, Brain Board! Buzzers at the ready."],

  // ---------- Party Mix ----------
  mixScore: [
    "And that game goes to... well, look at the board!",
    "Points on the board! On to the next one.",
    "Lovely stuff. What's next, I wonder?"
  ],
  mixChoose: [
    "Last place gets to pick the next game. Choose wisely!",
    "Bottom of the table? Then you choose what we play next. Every cloud!"
  ],
  mixPick_fakeout: ["Next up, Fake Out! Time to tell some porkies."],
  mixPick_whowrote: ["Next up, Who Wrote That? Let's see how well you know each other."],
  mixPick_blackjack: ["Next up, Blackjack! Ace the robot is shuffling the cards."],
  mixPick_ladder: ["Next up, Clue Ladder! How many clues do you need?"],
  mixPick_top5: ["Next up, Top Five! Five right, five wrong."],
  mixPick_hilo: ["Next up, Higher or Lower! Quick decisions only."],

  // ---------- Clue Ladder ----------
  ladderGo: [
    "Here's your first clue. Anybody brave enough already?",
    "Clue number one! It only gets easier from here.",
    "Who or what am I? Here comes the first clue."
  ],
  ladderEarly: [
    "Somebody's locked in already! Bold. Very bold.",
    "A lock-in on the first clue! Either a genius or a gambler."
  ],
  ladderReveal: [
    "Let's see who climbed the ladder!",
    "And the answer is...",
    "Did you get there in time?"
  ],
  ladderNobody: [
    "Nobody got it! Not even with all those clues. Tsk tsk.",
    "Oh dear. A ladder too far, I think."
  ],

  // ---------- Top 5 ----------
  top5Go: [
    "Five are right, five are wrong. Talk amongst yourselves!",
    "Here's the list. Which five belong at the top?",
    "Top five time! Have a good natter about it."
  ],
  top5Reveal: [
    "Let's count them down, from number five to number one!",
    "Here comes the real top five!"
  ],
  top5Perfect: [
    "All five! A perfect list! I'm genuinely impressed.",
    "Five out of five! Somebody's been reading encyclopaedias."
  ],

  // ---------- Higher or Lower ----------
  hiloGo: [
    "Which is more? Quick!",
    "Higher or lower? Go!",
    "Here's the next pair. Don't think too long!"
  ],
  hiloStreak: [
    "That streak is on fire!",
    "Another one! This streak is getting hot!",
    "Unstoppable! Keep it going!"
  ],
  hiloSplit: [
    "Ooh, you lot are split right down the middle on that one.",
    "A real head scratcher, that one!"
  ],

  // ---------- Showdown ----------
  sdSpin: [
    "Round and round the wheel goes!",
    "Spin that wheel! Where will it stop?",
    "Let's see which category we get!"
  ],
  sdChoose: [
    "The player at the bottom picks the category this time. A little helping hand!",
    "Last place, you're in charge. Pick a category!"
  ],
  sdBet: [
    "Place your bets! Safe, bold, or all in?",
    "How sure are you? Bet wisely!",
    "Bets, please! Fortune favours the brave. Usually."
  ],
  sdAllIn: [
    "All in! Somebody's feeling confident.",
    "An all in bet! Oh, I love a bit of drama."
  ],
  sdStreak: [
    "Three in a row! That's a streak bonus!",
    "On fire! Have some streak points!"
  ],
  sdFinal: [
    "It's the final showdown! Our top two go head to head!",
    "And now, the moment we've been waiting for. The final showdown!"
  ],
  sdBack: [
    "Everybody else, back a finalist! Pick the winner and get five hundred points.",
    "Who do you think will win the final? Place your support!"
  ],
  sdFinalWin: [
    "And the showdown goes to...",
    "What a final! And the winner of the showdown is..."
  ],

  // ---------- Hot Take ----------
  hotRate: [
    "Rate it, then guess the average. Be honest!",
    "How much do you agree? And what will everyone else say?",
    "Secret ratings, please. No peeking at your neighbour."
  ],
  hotReveal: [
    "Let's see what the room really thinks!",
    "The ratings are in. Brace yourselves.",
    "And the average is..."
  ],
  hotHot: [
    "Ooh, somebody has a very hot take! Spicy!",
    "We have a rebel in the room! Hottest take of the round!"
  ],

  // ---------- Inside Jokes ----------
  jokesGo: [
    "Here's one from the audience. Buzz if you know!",
    "Ooh, I don't understand this one at all. Do you?",
    "Somebody wrote this. Somebody in this room. Buzz in!"
  ],
  jokesReveal: [
    "Well, I suppose you had to be there!",
    "And that's the answer. Is anyone going to explain it to me?"
  ],

  // ---------- Pixel Peek ----------
  peekGo: [
    "Here's the photo. What could it be?",
    "Zooming out slowly. Buzz when you know!",
    "Eyes on the screen. What are we looking at?"
  ],
  peekReveal: [
    "And here's the full picture!",
    "Ta-da! Obvious now, isn't it?"
  ],

  // ---------- Hum Hunt ----------
  humReveal: [
    "That was my best performance yet.",
    "A classic! I could play it all night. Please don't make me.",
    "Lovely tune, that one."
  ],


  // ---------- Who Knows Who ----------
  knowWrite: [
    "Answer the questions about yourself. Honestly, please!",
    "Tell us a bit about yourself. Your friends will be tested on this."
  ],
  knowGuess: [
    "So, how well do you know your friends?",
    "Pick the answer you think is right. No pressure. Well, a bit.",
    "Let's find out who's been paying attention!"
  ],
  knowKnew: [
    "They know you so well! Lovely.",
    "Proper friends, that lot!",
    "Spot on! Somebody's been listening."
  ],
  knowNobody: [
    "Nobody knew! Do you even talk to each other?",
    "Not a single friend got it. Awkward!",
    "A total mystery! You're harder to read than a doctor's handwriting."
  ],

  mixPick_hottake: ["Next up, Hot Take! Spicy opinions ahead."],
  mixPick_peek: ["Next up, Pixel Peek! Squint those eyes."],
  mixPick_hum: ["Next up, Hum Hunt! Name that tune."],
  mixPick_know: ["Next up, Who Knows Who! How well do you know each other?"],
  mixPick_emoji: ["Next up, Emoji Charades! Speak fluent emoji!"],
  mixPick_caption: ["Next up, Caption Clash! Bring your best jokes."],
  mixPick_buckets: ["Next up, Two Buckets! Sort fast, think faster."],
  mixPick_auction: ["Next up, Bid and Name! Time to back up your boasts."],

  // ---------- Emoji Charades / Caption Clash / Two Buckets / Bid & Name ----------
  emojiChoose: [
    "Picking a secret phrase! Choose something fun to translate into emojis.",
    "Time to pick a phrase! Easy, medium, or feeling brave?"
  ],
  emojiGo: [
    "Emojis incoming! Guess what it means on your phone!",
    "No letters allowed! Decode those emojis, quick!"
  ],
  emojiReveal: [
    "Aha! Now those emojis make complete sense. Mostly.",
    "Brilliant clue-giving! Or brilliant guessing. Either way!"
  ],
  emojiNobody: [
    "Nobody got it! Those emojis will remain an ancient mystery.",
    "Stumped the whole room! Maybe one more emoji next time."
  ],
  capWrite: [
    "Look at that photo! Write your funniest caption on your phone.",
    "Time to get witty! Caption this scene, everybody."
  ],
  capVote: [
    "Head to head! Vote for the funnier caption on your phone.",
    "Two captions enter, one caption wins! Cast your votes."
  ],
  capWin: [
    "And the crowd has spoken! Comedy gold!",
    "A worthy winner! Somebody book them a comedy special."
  ],
  capTie: [
    "A dead heat! Equally hilarious, apparently.",
    "Split right down the middle! A tie!"
  ],
  bkGo: [
    "Two buckets! Tap the right one fast!",
    "Quick decision time! Which bucket does it belong in?"
  ],
  bkStreak: [
    "What a sorting streak! Unstoppable!",
    "On fire! Right bucket after right bucket!"
  ],
  aucBid: [
    "Bidding is open! How many can you name? Don't get carried away!",
    "Place your bids! Talk big, or let someone else walk into the trap."
  ],
  aucGo: [
    "Sold! Now prove it! Name them all before the clock runs out!",
    "The gavel's down! Fingers flying, start naming!"
  ],
  aucWin: [
    "They actually did it! Delivered under pressure!",
    "Bid met! What an absolute powerhouse of trivia!"
  ],
  aucBust: [
    "Busted! Overpromised and underdelivered. Bonus points for everyone else!",
    "Out of time! That bluff just paid out to the whole room!"
  ],

  // ---------- Audience and awards ----------
  crowd: [
    "We have an audience! Hello, lovely people!",
    "Welcome, audience! Cheer loudly, cheer often.",
    "More fans in the stands! Give us a wave."
  ],
  awards: [
    "And now, the awards!",
    "But wait, there's more! It's awards time!",
    "Before you go, some very special awards!"
  ],
  award_crowd: ["Crowd Favourite! The audience loves you!"],
  award_spy: ["Super Spy! Sneaky, very sneaky."],
  award_fooled: ["Master Liar! I'll never trust you again."],
  award_art: ["Star Artist! Somebody call a gallery."],
  award_buzz: ["Fastest Finger! Blink and you'd miss it."],
  award_reflex: ["Lightning Reflexes! Are you sure you're not a robot?"],
  award_close: ["Bullseye! Uncanny accuracy."],
  award_hot: ["Spice Lord! The hottest takes in the house."],
  award_bff: ["Best Friend! You know everybody's secrets."],
  award_open: ["Open Book! Everyone knows you inside out."],
  award_eye: ["Sharp Eye! Nothing gets past you."],
  award_right: ["Know-It-All! A walking encyclopedia."],
  award_gotFooled: ["Easily Fooled! Bless you."],
  award_wrong: ["Oops! Well, at least you were confident."],

  hurry: [
    "Five seconds!",
    "Tick tock! Hurry up!",
    "Quickly now!",
    "Come on, come on!",
    "Hurry, the clock is hungry!"
  ],
  winner: [
    "And the winner is... take a bow, you magnificent brain!",
    "We have a champion! Somebody frame this moment!",
    "Congratulations! You are officially the biggest brain in the room!",
    "And that's the game! Our winner takes the crown!"
  ],
  winnerTeam: [
    "And the winners are... the {team}! Take a bow!",
    "The {team} win! Absolutely magnificent!"
  ],
  tie: [
    "It's a tie! I couldn't have scripted it better. Well, I could, but I didn't.",
    "A draw! Everybody wins! Except everybody else."
  ]
};

/* ---------- spoken text and ids (shared with the voice generator) ---------- */

/** The text Lewis actually says for a line or question. */
export function spoken(text) {
  return String(text || '')
    .replace(/_{2,}/g, 'blank')
    .replace(/[\p{Extended_Pictographic}️‍]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// 64-bit FNV-1a (as two 32-bit halves): a short, stable file name for each line.
export function voiceId(text) {
  const s = spoken(text);
  let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x5bd1e995) ^ (b >>> 15);
  }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}

export const teamLine = (text, team) => text.replace(/\{team\}/g, team);
export const placeLine = (p) => `${p.name}! ${p.where}.`;

/** Every piece of text Lewis may say, for the voice generator. */
export function allSpokenLines() {
  const out = new Set();
  const teamNames = Object.values(TEAMS).map((t) => t.name);
  for (const pool of Object.values(LINES)) {
    for (const l of pool) {
      if (l.includes('{team}')) teamNames.forEach((n) => out.add(teamLine(l, n)));
      else out.add(l);
    }
  }
  for (const c of CATEGORIES) c.questions.forEach((q) => out.add(q.q));
  for (const list of Object.values(NUMERIC)) list.forEach((q) => out.add(q.q));
  FINALS.forEach((q) => out.add(q.q));
  FAKEOUT.forEach((p) => out.add(p.text));
  PLACES.forEach((p) => out.add(placeLine(p)));
  CLOSEST.forEach((q) => out.add(q.q));
  PROMPTS.forEach((p) => out.add(p));
  HOT_TAKES.forEach((h) => out.add(h));
  LADDER.forEach((m) => m.clues.forEach((c) => out.add(c)));
  TOP5.forEach((t) => out.add(t.q));
  HILO.forEach((c) => out.add(c.q));
  return [...out].map((t) => spoken(t)).filter(Boolean);
}

/* ---------- picking lines ---------- */

const used = new Map();

/** A random line of this kind (no repeats until the pool runs out). team: team name for {team} lines. */
export function line(kind, team = null) {
  const pool = LINES[kind];
  if (!pool?.length) return '';
  let left = used.get(kind);
  if (!left || !left.length) {
    left = pool.map((_, i) => i);
    used.set(kind, left);
  }
  const i = left.splice(Math.floor(Math.random() * left.length), 1)[0];
  return team ? teamLine(pool[i], team) : pool[i];
}
