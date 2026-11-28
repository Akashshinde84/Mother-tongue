import { CURRICULUM } from "../data/curriculum.js";

export function translateText(text, sourceLanguage, targetLanguage) {
  const normalized = text.trim().toLowerCase();
  if (!normalized) return { found: false, text: "" };
  const sourceLesson = CURRICULUM.find((lesson) => lesson.language === sourceLanguage);
  const targetLesson = CURRICULUM.find((lesson) => lesson.language === targetLanguage);
  if (!targetLesson) return { found: false, text: "" };
  for (const [index, word] of targetLesson.vocabulary.entries()) {
    if (normalized === word.toLowerCase()) {
      const meaning = targetLesson.vocabulary_details[index]?.meaning;
      if (sourceLanguage === "English") return { found: true, text: word };
      return { found: true, text: meaning || word };
    }
  }
  for (const lesson of CURRICULUM) {
    if (lesson.language !== sourceLanguage) continue;
    for (const [index, word] of lesson.vocabulary.entries()) {
      if (normalized === word.toLowerCase()) {
        const meaning = lesson.vocabulary_details[index]?.meaning;
        if (targetLanguage === "English") return { found: true, text: meaning };
        const targetIndex = targetLesson.vocabulary_details.findIndex((detail) => detail.meaning === meaning);
        if (targetIndex >= 0) return { found: true, text: targetLesson.vocabulary[targetIndex] };
      }
    }
  }
  if (sourceLanguage === "English") {
    for (const lesson of CURRICULUM) {
      if (lesson.language !== targetLanguage) continue;
      const index = lesson.vocabulary_details.findIndex((detail) => detail.meaning.toLowerCase() === normalized);
      if (index >= 0) return { found: true, text: lesson.vocabulary[index] };
    }
  }
  return { found: false, text: "" };
}
