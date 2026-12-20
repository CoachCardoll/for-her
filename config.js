/* ===========================================================
   SETTINGS: edit everything in here to make it yours!
   =========================================================== */
export const CONFIG = {
  herName: "Mon Sherry",
  catName: "Mochi",
  startYear: 2026,
  startMonth: 4,
  startDay: 19,

  // Optional birthday celebration: "MM-DD" (e.g. "08-14"). Leave "" until you want to set it.
  herBirthday: "",

  // Background music. Leave "" for the built-in music box tune,
  // or upload an mp3 next to index.html and write its name, e.g. "our-song.mp3"
  musicFile: "",

  // Sticky note in the living room: a different one each day
  notes: [
    "Good morning, future wife.",
    "You make ordinary days feel like a holiday.",
    "Drink some water, eat something good, and remember I’m proud of you.",
    "I still think about the day you said “let’s get married.”",
    "You’re my favorite notification.",
    "Thank you for choosing me, every single day.",
    "Don't forget your dailies. :3"
  ],

  // Jar of hearts: write as many as you want!
  reasons: [
    "The way you pay attention to every details.",
    "You make me want to be a better person.",
    "You remember the tiny things I say.",
    "Your hugs is the best.",
    "I love you cause you are my baby.",
    "You said “let’s get married” as a joke, and I haven’t stopped smiling since.",
    "You’re cute when you’re sleepy.",
    "You believe in me even when I don’t."
  ],

  // Letters on the coffee table. "unlock" (year-month-day) locks one until that date.
  letters: [
    { emoji: "🌧️", title: "Open when you’re sad",
      text: "Hey you.\nIt’s okay to have a sad day. You don’t have to fix it right now.\nI’m one message away, always.\n— me" },
    { emoji: "🌙", title: "Open when you can’t sleep",
      text: "Close your eyes and imagine me humming badly next to you.\nBreathe in… breathe out…\nGoodnight, my favorite person." },
    { emoji: "📚", title: "Open when you’re stressed",
      text: "You’ve handled every hard thing so far. This one too.\nRemember to take a break, because you deserve some rest too." },
    { emoji: "💍", title: "Open on our anniversary", unlock: "2027-04-19",
      text: "Happy anniversary! I love you so much." }
  ],

  // Photo frames. Upload pictures into a "photos" folder next to index.html.
  // You can add a caption inside "" for each photo anytime!
  photos: [
    { src: "photos/memory-1.jpg", caption: "" },
    { src: "photos/memory-2.jpg", caption: "" },
    { src: "photos/memory-3.jpg", caption: "" }
  ],

  // The radio: paste any Spotify playlist, album, or track URL below to embed it directly
  // inside the radio player (e.g. "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M").
  // Leave "" until you're ready to personalize!
  spotifyPlaylist: "",

  // Optional individual song dedications. Any Spotify track/album/playlist link embeds right in the radio!
  // Example: { title: "Song name", artist: "Artist", note: "Why this song reminds me of you.", link: "https://open.spotify.com/track/..." }
  songs: [],

  // The diary on the bedroom bookshelf: little moments from your story.
  // Add more like: { date: "Our first date", text: "What happened." }
  diary: [
    { date: "19 April", text: "You jokingly said “let’s get married.” I pretended to think about it. (I didn’t need to.)" }
  ],

  // The bed: goodnight messages (one is picked at random)
  goodnights: [
    "Goodnight. I hope you dream of something warm and silly.",
    "Rest now. Tomorrow’s problems can wait until tomorrow.",
    "Sleep well, future wife."
  ],

  mirrorMessage: "Look who’s here: my favorite person in the whole world.",

  // Shown once she has found everything in the house & garden
  secretMessage: "You explored every corner of our little house, but there are always more to explore soon, just like us exploring each other every time.",

  // ---- Garden & Kitchen extras (customize whenever you like!) ----
  gardenNote: "Sit here with me for a minute. Just the breeze, the roses, and nowhere else we need to be.",
  flowerMessage: "Roses for my favorite person, mixed with wildflowers just because every bloom reminds me of you.",
  initialWishes: [
    "More slow evenings together.",
    "A cozy little home of our own someday.",
    "Always laughing at the smallest things."
  ],
  foods: [
    { emoji: "🍜", name: "Warm ramen night", note: "Extra cozy broth & soft-boiled eggs." },
    { emoji: "🍣", name: "Sushi date", note: "You get the last salmon piece." },
    { emoji: "🍝", name: "Creamy pasta", note: "With garlic bread on the side." },
    { emoji: "🧋", name: "Boba & snacks walk", note: "Sweet treat + holding hands." },
    { emoji: "🍕", name: "Movie & pizza night", note: "Blanket fort strongly encouraged." },
    { emoji: "🥘", name: "Homemade dinner", note: "I’ll cook, you pick the playlist." },
    { emoji: "🍰", name: "Café & dessert run", note: "Two forks, one cake." }
  ],
  teaMenu: [
    { emoji: "🍵", name: "Warm honey chamomile", msg: "Steeping slowly for you. Take a deep breath and relax your shoulders." },
    { emoji: "🧋", name: "Iced brown sugar milk tea", msg: "Sweetened just the way you like it. Don’t forget some water too!" },
    { emoji: "☕", name: "Creamy vanilla latte", msg: "A gentle boost for today — I’m rooting for you." },
    { emoji: "🍫", name: "Hot cocoa with marshmallows", msg: "Extra marshmallows on top, warm hug included." }
  ],
  bucketList: [
    "Watch a sunset together",
    "Cook a cozy dinner from scratch",
    "Have a midnight snack & movie marathon",
    "Take a photo booth strip together",
    "Stargaze somewhere quiet",
    "Visit a flower garden in bloom"
  ],
  coopGames: [
    { emoji: "🌾", name: "Cozy farming co-op", note: "You decorate the house, I’ll water the crops." },
    { emoji: "🧩", name: "Two-player puzzle adventure", note: "Zero blaming each other (mostly)." },
    { emoji: "🏎️", name: "Friendly kart racing", note: "Loser buys snacks next time." },
    { emoji: "🎧", name: "Lo-fi & chill side-by-side", note: "Our own games, same desk, holding hands between rounds." },
    { emoji: "🍿", name: "Watch party on dual screens", note: "Blanket + snacks + cozy anime or movie." }
  ],
  hobbies: [
    { emoji: "📚", name: "Swap favorite manga chapters", note: "Curl up on the bean bags and read side by side." },
    { emoji: "🎨", name: "Doodle portraits of each other", note: "Bonus points for drawing Cinnamoroll & Mochi too." },
    { emoji: "🎵", name: "Build a new shared playlist", note: "Take turns picking songs that match today’s vibe." },
    { emoji: "🧶", name: "Cozy craft & tea afternoon", note: "Slow pace, warm drinks, zero rush." },
    { emoji: "🎲", name: "Board game night on the rug", note: "Winner picks dessert." }
  ]
};
