import test from "node:test";
import assert from "node:assert/strict";
import { createProfile, getActiveProfile, readState, recordLessonComplete, recordQuizResult, signOutProfile } from "../src/services/storage.js";

const values = new Map();
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
  removeItem: (key) => values.delete(key),
};

test("local profiles and progress persist in browser storage", () => {
  values.clear();
  const profile = createProfile({ name: "Test Learner", nativeLanguage: "English", targetLanguage: "Spanish", level: "beginner" });
  assert.equal(profile.name, "Test Learner");
  assert.equal(getActiveProfile().targetLanguage, "Spanish");
  recordLessonComplete("es-greetings");
  recordQuizResult({ lessonId: "es-greetings", percentage: 100 });
  const saved = readState().profiles[0];
  assert.deepEqual(saved.completedLessons, ["es-greetings"]);
  assert.equal(saved.quizResults[0].percentage, 100);
  signOutProfile();
  assert.equal(getActiveProfile(), null);
});
