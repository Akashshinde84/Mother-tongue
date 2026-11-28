export const LANGUAGES = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "mr", name: "Marathi", nativeName: "मराठी" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "es", name: "Spanish", nativeName: "Español" },
  { code: "fr", name: "French", nativeName: "Français" },
  { code: "de", name: "German", nativeName: "Deutsch" },
];

const greetings = {
  English: [["Hello", "Hello"], ["Good morning", "Good morning"], ["Thank you", "Thank you"], ["Please", "Please"], ["Goodbye", "Goodbye"]],
  Marathi: [["नमस्कार", "Hello"], ["सुप्रभात", "Good morning"], ["धन्यवाद", "Thank you"], ["कृपया", "Please"], ["निरोप", "Goodbye"]],
  Hindi: [["नमस्ते", "Hello"], ["सुप्रभात", "Good morning"], ["धन्यवाद", "Thank you"], ["कृपया", "Please"], ["अलविदा", "Goodbye"]],
  Spanish: [["Hola", "Hello"], ["Buenos días", "Good morning"], ["Gracias", "Thank you"], ["Por favor", "Please"], ["Adiós", "Goodbye"]],
  French: [["Bonjour", "Hello"], ["Bonjour", "Good morning"], ["Merci", "Thank you"], ["S’il vous plaît", "Please"], ["Au revoir", "Goodbye"]],
  German: [["Hallo", "Hello"], ["Guten Morgen", "Good morning"], ["Danke", "Thank you"], ["Bitte", "Please"], ["Auf Wiedersehen", "Goodbye"]],
};

const topics = [
  ["greetings", "Greetings", "Meet someone politely", "Hello", "Hello", greetings],
  ["numbers", "Numbers", "Count from one to five", "One", "One", { English: [["one","one"],["two","two"],["three","three"],["four","four"],["five","five"]], Marathi: [["एक","one"],["दोन","two"],["तीन","three"],["चार","four"],["पाच","five"]], Hindi: [["एक","one"],["दो","two"],["तीन","three"],["चार","four"],["पाँच","five"]], Spanish: [["uno","one"],["dos","two"],["tres","three"],["cuatro","four"],["cinco","five"]], French: [["un","one"],["deux","two"],["trois","three"],["quatre","four"],["cinq","five"]], German: [["eins","one"],["zwei","two"],["drei","three"],["vier","four"],["fünf","five"]] }],
  ["colors", "Colors", "Name common colors", "Red", "Red", { English: [["red","red"],["blue","blue"],["green","green"],["yellow","yellow"],["white","white"]], Marathi: [["लाल","red"],["निळा","blue"],["हिरवा","green"],["पिवळा","yellow"],["पांढरा","white"]], Hindi: [["लाल","red"],["नीला","blue"],["हरा","green"],["पीला","yellow"],["सफ़ेद","white"]], Spanish: [["rojo","red"],["azul","blue"],["verde","green"],["amarillo","yellow"],["blanco","white"]], French: [["rouge","red"],["bleu","blue"],["vert","green"],["jaune","yellow"],["blanc","white"]], German: [["rot","red"],["blau","blue"],["grün","green"],["gelb","yellow"],["weiß","white"]] }],
  ["family", "Family", "Talk about close family", "Mother", "Mother", { English: [["mother","mother"],["father","father"],["sister","sister"],["brother","brother"],["family","family"]], Marathi: [["आई","mother"],["वडील","father"],["बहिण","sister"],["भाऊ","brother"],["कुटुंब","family"]], Hindi: [["माँ","mother"],["पिता","father"],["बहन","sister"],["भाई","brother"],["परिवार","family"]], Spanish: [["madre","mother"],["padre","father"],["hermana","sister"],["hermano","brother"],["familia","family"]], French: [["mère","mother"],["père","father"],["sœur","sister"],["frère","brother"],["famille","family"]], German: [["Mutter","mother"],["Vater","father"],["Schwester","sister"],["Bruder","brother"],["Familie","family"]] }],
  ["food", "Food", "Ask for everyday food", "Water", "Water", { English: [["water","water"],["bread","bread"],["rice","rice"],["apple","apple"],["tea","tea"]], Marathi: [["पाणी","water"],["ब्रेड","bread"],["भात","rice"],["सफरचंद","apple"],["चहा","tea"]], Hindi: [["पानी","water"],["रोटी","bread"],["चावल","rice"],["सेब","apple"],["चाय","tea"]], Spanish: [["agua","water"],["pan","bread"],["arroz","rice"],["manzana","apple"],["té","tea"]], French: [["eau","water"],["pain","bread"],["riz","rice"],["pomme","apple"],["thé","tea"]], German: [["Wasser","water"],["Brot","bread"],["Reis","rice"],["Apfel","apple"],["Tee","tea"]] }],
  ["travel", "Travel", "Use basic travel words", "Where", "Where", { English: [["where","where"],["station","station"],["ticket","ticket"],["hotel","hotel"],["help","help"]], Marathi: [["कुठे","where"],["स्टेशन","station"],["तिकीट","ticket"],["हॉटेल","hotel"],["मदत","help"]], Hindi: [["कहाँ","where"],["स्टेशन","station"],["टिकट","ticket"],["होटल","hotel"],["मदद","help"]], Spanish: [["dónde","where"],["estación","station"],["billete","ticket"],["hotel","hotel"],["ayuda","help"]], French: [["où","where"],["gare","station"],["billet","ticket"],["hôtel","hotel"],["aide","help"]], German: [["wo","where"],["Bahnhof","station"],["Fahrkarte","ticket"],["Hotel","hotel"],["Hilfe","help"]] }],
];

export const CURRICULUM = LANGUAGES.flatMap((language) =>
  topics.map(([slug, title, objective, prompt, promptMeaning, wordSets], topicIndex) => {
    const words = wordSets[language.name];
    const first = words[0];
    const second = words[1];
    return {
      id: `${language.code}-${slug}`,
      language: language.name,
      language_code: language.code,
      level: "beginner",
      title: `${title} in ${language.name}`,
      objective,
      content: `This beginner lesson introduces practical ${title.toLowerCase()} words. Repetition and short examples help you recognize and use them in context.`,
      instruction_language: "English",
      explanation: `Start with each target-language word, say it aloud, then use the English meaning to check understanding. Practice the first and second words together.`,
      objectives: [`Recognize five ${title.toLowerCase()} words`, `Pronounce each word`, `Use one phrase in context`],
      vocabulary: words.map(([word]) => word),
      vocabulary_details: words.map(([word, meaning]) => ({
        meaning,
        transliteration: "",
        example: `${word}.`,
        example_translation: meaning,
      })),
      examples: [
        { text: first[0], translation: first[1], note: "First example" },
        { text: second[0], translation: second[1], note: "Practice together" },
      ],
      exercises: [
        { id: "meaning", type: "multiple-choice", prompt: `What does "${first[0]}" mean?`, options: words.map(([, meaning]) => meaning), answer: first[1], explanation: `"${first[0]}" means "${first[1]}".` },
        { id: "fill", type: "fill-in-the-blank", prompt: `Complete the word: ${second[0]}`, answer: second[0], explanation: `The correct answer is "${second[0]}".` },
      ],
      quiz: {
        id: `${language.code}-${slug}-quiz`,
        title: `${title} check`,
        language: language.name,
        level: "beginner",
        questions: words.slice(0, 3).map(([word, meaning], index) => ({
          id: `${slug}-${index}`,
          prompt: `Which English meaning matches "${word}"?`,
          options: [...new Set([meaning, ...words.filter((_, i) => i !== index).map(([, m]) => m)].slice(0, 4))],
          answer: meaning,
          explanation: `"${word}" means "${meaning}".`,
        })),
      },
    };
  }),
);

export function getLesson(id) {
  return CURRICULUM.find((lesson) => lesson.id === id) || null;
}

