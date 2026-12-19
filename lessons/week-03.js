/* Week 3: Werkwoorden in de tegenwoordige tijd (les l2) */
registerWeek(3,{
 ut:"Vertel wat je werk is.",
 gdone:["Werkwoordvervoegingen", "Tegenwoordige tijd"],
 fd:{"работаю": ["работаешь", "работает", "работаем"], "работает": ["работаю", "работают", "работаем"], "работаем": ["работаю", "работаете", "работают"]},
 words:[
  {"id": "rabota", "ru": "работа", "nl": "werk", "ph": "ra-BO-ta", "ex": "Моя работа интересная.", "exnl": "Mijn werk is interessant.", "cat": "Werk"},
  {"id": "rabotat", "ru": "работать", "nl": "werken", "ph": "ra-BO-tat", "ex": "Я работаю инженером.", "exnl": "Ik werk als ingenieur.", "cat": "Werk"},
  {"id": "govorit", "ru": "говорить", "nl": "spreken", "ph": "ga-wa-RIET", "ex": "Он говорит по-русски.", "exnl": "Hij spreekt Russisch.", "cat": "Gesprekken"},
  {"id": "ponimat", "ru": "понимать", "nl": "begrijpen", "ph": "pa-ni-MAT", "ex": "Я немного понимаю.", "exnl": "Ik begrijp een beetje.", "cat": "Gesprekken"},
  {"id": "mama", "ru": "мама", "nl": "mama", "ph": "MA-ma", "ex": "Моя мама живёт в Роттердаме.", "exnl": "Mijn moeder woont in Rotterdam.", "cat": "Familie"},
  {"id": "papa", "ru": "папа", "nl": "papa", "ph": "PA-pa", "ex": "Мой папа любит машины.", "exnl": "Mijn vader houdt van auto's.", "cat": "Familie"},
 ],
 lesson:{
  "id":"l2",
  "lvl":"A1",
  "t":"Werkwoorden in de tegenwoordige tijd",
  "goal":"Je vervoegt regelmatige werkwoorden op -ать en praat over je werk.",
  "v":["rabota", "rabotat", "govorit", "ponimat", "mama", "papa"],
  "g":"Werkwoorden op <b>-ать</b> (voor de eerste vervoeging) vervoeg je door de uitgang te vervangen: <span class=ru>я работаю, ты работаешь, он/она работает, мы работаем, вы работаете, они работают</span>. De stam is <b>работа-</b> (de infinitief minus -ть, dus werk-). Let op: <i>говорить</i> en <i>понимать</i> horen er niet allemaal bij: понимать volgt hetzelfde patroon (я понимаю), говорить heeft -ю, -ишь, -ит (я говорю, ты говоришь).",
  "ex":[["Я работаю инженером.", "Ik werk als ingenieur."], ["Ты говоришь по-русски?", "Spreek jij Russisch?"], ["Мы работаем вместе.", "Wij werken samen."]],
  "x":[
   {"t": "fill", "q": "Я ___ . (работать)", "a": ["работаю"], "e": "я → -ю: работаю."},
   {"t": "fill", "q": "Он ___ . (работать)", "a": ["работает"], "e": "он/она → -ет: работает."},
   {"t": "fill", "q": "Мы ___ . (работать)", "a": ["работаем"], "e": "мы → -ем: работаем."},
   {"t": "mc", "q": "Wat betekent «Ты работаешь»?", "o": ["Jij werkt", "Hij werkt", "Wij werken", "Ik werk"], "a": 0, "e": "ты + -ешь = jij."},
   {"t": "type", "q": "Vertaal: Ik werk.", "a": ["Я работаю"], "e": "Я + работаю."},
   {"t": "order", "q": "Zet in volgorde: Ik werk als ingenieur.", "w": ["Я", "работаю", "инженером"], "e": "Het beroep staat na ‘работать’ in de creatieve naamval (инженером)."},
   {"t": "type", "q": "Vertaal: Ik begrijp.", "a": ["Я понимаю"], "e": "понимать → я понимаю."},
  ]
 }
});
