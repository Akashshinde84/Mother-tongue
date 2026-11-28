import test from "node:test";
import assert from "node:assert/strict";
import { answerAssistant } from "../src/services/assistant.js";

const profile = { name: "Asha", targetLanguage: "Spanish" };

test("assistant responds to greetings, vocabulary, quiz, and recommendations", () => {
  assert.match(answerAssistant("hello", profile), /Hello, Asha/);
  assert.match(answerAssistant("What does hola mean?", profile), /Hello/);
  assert.match(answerAssistant("Give me a quiz question", profile), /Try this quiz question/);
  assert.match(answerAssistant("recommend a lesson", profile), /Spanish/);
});

test("assistant gives a clear supported-scope fallback", () => {
  assert.match(answerAssistant("Explain quantum physics", profile), /rule-based local learning assistant/);
});
