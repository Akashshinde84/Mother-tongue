import { CURRICULUM } from "../data/curriculum.js";
import { getActiveProfile } from "./storage.js";

export function getProgress() {
  const profile = getActiveProfile();
  if (!profile) return null;
  const languageLessons = CURRICULUM.filter((lesson) => lesson.language === profile.targetLanguage);
  const completed = new Set(profile.completedLessons || []);
  const quizResults = profile.quizResults || [];
  const average = quizResults.length
    ? Math.round(quizResults.reduce((sum, result) => sum + result.percentage, 0) / quizResults.length)
    : 0;
  const activityDates = [...new Set((profile.activities || []).map((item) => item.date.slice(0, 10)))];
  return {
    completedLessons: languageLessons.filter((lesson) => completed.has(lesson.id)).length,
    remainingLessons: languageLessons.filter((lesson) => !completed.has(lesson.id)).length,
    totalLessons: languageLessons.length,
    quizzesTaken: quizResults.length,
    averageScore: average,
    completion: languageLessons.length ? Math.round(languageLessons.filter((lesson) => completed.has(lesson.id)).length / languageLessons.length * 100) : 0,
    xp: (completed.size ? completed.size * 20 : 0) + quizResults.reduce((sum, result) => sum + result.percentage, 0),
    streak: activityDates.length,
    activities: profile.activities || [],
  };
}
