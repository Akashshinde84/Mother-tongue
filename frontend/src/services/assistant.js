import { CURRICULUM } from "../data/curriculum.js";
import { translateText } from "./translation.js";

export function answerAssistant(question, profile) {
  const text = question.trim();
  const lower = text.toLowerCase();
  if (!text) return "Please enter a question.";
  if (/^(hello|hi|hey)\b/.test(lower)) return `Hello${profile?.name ? `, ${profile.name}` : ""}! You are learning ${profile?.targetLanguage || "a language"}. Try a short greeting, or ask me for vocabulary.`;
  if (lower.includes("quiz") || lower.includes("question")) {
    const lesson = CURRICULUM.find((item) => item.language === profile?.targetLanguage) || CURRICULUM[0];
    const word = lesson.vocabulary_details[0];
    return `Try this quiz question: What does "${lesson.vocabulary[0]}" mean? Options: ${lesson.vocabulary_details.map((item) => item.meaning).slice(0, 4).join(", ")}. The answer is "${word.meaning}".`;
  }
  if (lower.includes("recommend") || lower.includes("next lesson")) {
    const lesson = CURRICULUM.find((item) => item.language === profile?.targetLanguage) || CURRICULUM[0];
    return `Your next useful lesson is "${lesson.title}". It teaches practical beginner vocabulary.`;
  }
  const translation = CURRICULUM.flatMap((lesson) => lesson.vocabulary_details.map((detail, index) => ({ word: lesson.vocabulary[index], meaning: detail.meaning, lesson })))
    .find((entry) => lower.includes(entry.word.toLowerNormal?.() || entry.word.toLowerCase()) || lower.includes(entry.meaning));
  if (translation) return `"${translation.word}" means "${translation.meaning}" in English. It appears in the ${translation.lesson.title} lesson.`;
  const translationMatch = translateText(text.replace(/^translate\s+/i, "").trim(), "English", profile?.targetLanguage);
  if (translationMatch.found) return `A local translation is available: "${translationMatch.text}".`;
  if (/(grammar|sentence|capital|punctuation)/.test(lower)) return "I can explain supported basics: begin sentences with a capital letter, end statements with a period, and use a question mark for questions. For more, open the Grammar Coach.";
  if (/(conversation|café|cafe|introduce|greet)/.test(lower)) return `Try: "Hello, my name is ${profile?.name || "..."}. I am learning ${profile?.targetLanguage || "this language"}." You can also repeat the lesson greeting examples aloud.`;
  return "I am a rule-based local learning assistant. I can help with lesson recommendations, local vocabulary meanings, basic grammar, conversation starters, and quiz questions. I cannot translate arbitrary text reliably; please use the Translation page for supported dictionary phrases.";
}
