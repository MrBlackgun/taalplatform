/* Week 2: Hallo zeggen en jezelf voorstellen (les l1) */
registerWeek(2,{
 ut:"Stel jezelf voor in twee zinnen.",
 gdone:["Persoonlijke voornaamwoorden"],
 fd:{"вас": ["тебя", "меня", "ты"]},
 words:[
  {"id": "privet", "ru": "привет", "nl": "hoi (informeel)", "ph": "pri-WJET", "ex": "Привет, как дела?", "exnl": "Hoi, hoe gaat het?", "cat": "Gesprekken"},
  {"id": "zdr", "ru": "здравствуйте", "nl": "goedendag (formeel)", "ph": "ZDRAST-vooej-tje", "ex": "Здравствуйте, меня зовут Иван.", "exnl": "Goedendag, ik heet Ivan.", "cat": "Gesprekken"},
  {"id": "spasibo", "ru": "спасибо", "nl": "dank je", "ph": "spa-SI-ba", "ex": "Спасибо за помощь!", "exnl": "Bedankt voor de hulp!", "cat": "Basiswoorden"},
  {"id": "pozh", "ru": "пожалуйста", "nl": "alsjeblieft / graag gedaan", "ph": "pa-ZJAL-oe-sta", "ex": "Пожалуйста, один кофе.", "exnl": "Eén koffie, alstublieft.", "cat": "Basiswoorden"},
  {"id": "da", "ru": "да", "nl": "ja", "ph": "da", "ex": "Да, я понимаю.", "exnl": "Ja, ik begrijp het.", "cat": "Basiswoorden"},
  {"id": "net", "ru": "нет", "nl": "nee", "ph": "njet", "ex": "Нет, спасибо.", "exnl": "Nee, dank je.", "cat": "Basiswoorden"},
  {"id": "menya", "ru": "меня зовут", "nl": "ik heet", "ph": "mi-NJA za-WOET", "ex": "Меня зовут Мартин.", "exnl": "Ik heet Martin.", "cat": "Gesprekken"},
  {"id": "priyatno", "ru": "очень приятно", "nl": "aangenaam", "ph": "O-tsjin pri-JAT-na", "ex": "Очень приятно, Анна.", "exnl": "Aangenaam, Anna.", "cat": "Gesprekken"},
  {"id": "ya", "ru": "я", "nl": "ik", "ph": "ja", "ex": "Я живу в Нидерландах.", "exnl": "Ik woon in Nederland.", "cat": "Basiswoorden"},
  {"id": "ty", "ru": "ты", "nl": "jij (informeel)", "ph": "ty", "ex": "Ты работаешь?", "exnl": "Werk jij?", "cat": "Basiswoorden"},
  {"id": "vy", "ru": "вы", "nl": "u / jullie", "ph": "vy", "ex": "Вы говорите по-русски?", "exnl": "Spreekt u Russisch?", "cat": "Basiswoorden"},
 ],
 lesson:{
  "id":"l1",
  "lvl":"A1",
  "t":"Hallo zeggen en jezelf voorstellen",
  "goal":"Je kunt groeten (formeel en informeel), je naam zeggen en een ander vragen hoe die heet.",
  "v":["privet", "zdr", "spasibo", "pozh", "da", "net", "menya", "priyatno", "ya", "ty", "vy"],
  "g":"<b>Geen ‘zijn’ in de tegenwoordige tijd.</b> Je zegt gewoon <span class=ru>Я студент</span> (ik ben student). <b>Ты</b> gebruik je tegen vrienden en familie, <b>вы</b> tegen onbekenden en in het formeel. Dus: informeel <span class=ru>Как тебя зовут?</span>, formeel <span class=ru>Как вас зовут?</span> (Hoe heet je / hoe heet u?).",
  "ex":[["Привет! Меня зовут Мартин. А тебя?", "Hoi! Ik heet Martin. En jij?"], ["Здравствуйте! Как вас зовут?", "Goedendag! Hoe heet u?"]],
  "x":[
   {"t": "mc", "q": "Wat betekent «спасибо»?", "o": ["alsjeblieft", "dank je", "ja", "nee"], "a": 1, "e": "спасибо = dank je. «Пожалуйста» is alsjeblieft / graag gedaan."},
   {"t": "mc", "q": "Welke groet is formeel?", "o": ["привет", "здравствуйте"], "a": 1, "e": "«Здравствуйте» gebruik je tegen onbekenden of in formele situaties; «привет» is informeel."},
   {"t": "type", "q": "Vertaal: Ik heet Martin.", "a": ["Меня зовут Мартин"], "e": "Letterlijk: ‘mij noemen ze Martin’ — Меня зовут + naam."},
   {"t": "fill", "q": "Как ___ зовут? (formeel: u)", "a": ["вас"], "e": "Formeel: Как вас зовут? Informeel: Как тебя зовут?"},
   {"t": "order", "q": "Zet in volgorde: Aangenaam, Anna.", "w": ["Очень", "приятно", "Анна"], "e": "Очень приятно = ‘zeer aangenaam’."},
   {"t": "type", "q": "Vertaal: Nee, dank je.", "a": ["Нет, спасибо", "Нет спасибо"], "e": "нет = nee, спасибо = dank je."},
   {"t": "mc", "q": "Hoe zeg je ‘Ik ben Martin’ in de tegenwoordige tijd?", "o": ["Я есть Мартин", "Я Мартин", "Я быть Мартин"], "a": 1, "e": "Er is geen werkwoord ‘zijn’ nodig: Я Мартин."},
  ]
 }
});
