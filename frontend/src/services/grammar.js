export const SUPPORTED_GRAMMAR = ["English", "Marathi", "Hindi", "Spanish", "French", "German"];

export function correctGrammar(text, language) {
  let corrected = text.trim();
  const explanations = [];
  if (!corrected) return { correctedText: "", explanations: ["Enter text to check."] };
  if (language === "English") {
    if (corrected[0] && /[a-z]/.test(corrected[0])) {
      corrected = corrected[0].toUpperCase() + corrected.slice(1);
      explanations.push("The first word of a sentence starts with a capital letter.");
    }
    if (!/[.!?]$/.test(corrected)) {
      corrected += ".";
      explanations.push("A complete statement needs final punctuation.");
    }
    const replacements = [
      [/\bteh\b/gi, "the", "“teh” is commonly misspelled “the”."],
      [/\bim\b/gi, "I'm", "“im” should include an apostrophe in “I'm”."],
      [/\bcant\b/gi, "can't", "“cant” should include an apostrophe in “can't”."],
      [/\byour welcome\b/gi, "you're welcome", "Use “you're welcome” here."],
    ];
    replacements.forEach(([pattern, replacement, explanation]) => {
      if (pattern.test(corrected)) {
        corrected = corrected.replace(pattern, replacement);
        explanations.push(explanation);
      }
    });
  } else {
    corrected = corrected[0]?.toUpperCase() + corrected.slice(1);
    if (!/[.!?。؟]$/.test(corrected)) {
      corrected += ".";
      explanations.push("Final punctuation was added at the end of the sentence.");
    }
  }
  if (!explanations.length) explanations.push("No supported rule changes were found. Review of complex grammar is not available.");
  return { correctedText: corrected, explanations };
}
