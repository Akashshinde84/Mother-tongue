import test from "node:test";
import assert from "node:assert/strict";
import { CURRICULUM, LANGUAGES, getLesson } from "../src/data/curriculum.js";
import { translateText } from "../src/services/translation.js";
import { correctGrammar } from "../src/services/grammar.js";

test("all six languages have a usable beginner course", () => {
  assert.equal(LANGUAGES.length, 6);
  for (const language of LANGUAGES) {
    const lessons = CURRICULUM.filter((lesson) => lesson.language === language.name);
    assert.equal(lessons.length, 6);
    assert.ok(lessons.every((lesson) => lesson.vocabulary.length >= 5));
  }
});

test("lesson lookup, local translation, and grammar corrections are deterministic", () => {
  assert.equal(getLesson("es-greetings")?.language, "Spanish");
  assert.equal(translateText("hello", "English", "Spanish").found, true);
  assert.equal(translateText("Hola", "Spanish", "English").text, "Hello");
  assert.equal(correctGrammar("hello", "English").correctedText, "Hello.");
  assert.match(correctGrammar("hello", "English").correctedText, /\.$/);
});
