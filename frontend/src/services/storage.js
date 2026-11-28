const STATE_KEY = "ai-mother-tongue-state-v1";

export function readState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STATE_KEY));
    return parsed && typeof parsed === "object" ? parsed : { profiles: [], activeProfileId: null };
  } catch {
    return { profiles: [], activeProfileId: null };
  }
}

export function writeState(state) {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
  return state;
}

export function createProfile({ name, nativeLanguage, targetLanguage, level }) {
  if (!name?.trim()) throw new Error("Please enter a learner name.");
  const state = readState();
  const id = crypto.randomUUID();
  const profile = {
    id,
    name: name.trim(),
    nativeLanguage,
    targetLanguage,
    level,
    completedLessons: [],
    quizResults: [],
    activities: [],
    chatHistory: [],
    translationHistory: [],
    dailyGoal: 15,
  };
  state.profiles.push(profile);
  state.activeProfileId = id;
  writeState(state);
  return profile;
}

export function getActiveProfile() {
  const state = readState();
  return state.profiles.find((profile) => profile.id === state.activeProfileId) || null;
}

export function updateActiveProfile(changes) {
  const state = readState();
  const index = state.profiles.findIndex((profile) => profile.id === state.activeProfileId);
  if (index < 0) throw new Error("Create or select a learner profile first.");
  state.profiles[index] = { ...state.profiles[index], ...changes };
  writeState(state);
  return state.profiles[index];
}

export function switchProfile(id) {
  const state = readState();
  if (!state.profiles.some((profile) => profile.id === id)) throw new Error("Profile not found.");
  state.activeProfileId = id;
  writeState(state);
  return getActiveProfile();
}

export function deleteActiveProfile() {
  const state = readState();
  state.profiles = state.profiles.filter((profile) => profile.id !== state.activeProfileId);
  state.activeProfileId = state.profiles[0]?.id || null;
  writeState(state);
  return state.activeProfileId;
}

export function signOutProfile() {
  const state = readState();
  state.activeProfileId = null;
  writeState(state);
  return state;
}

export function recordLessonComplete(lessonId) {
  const profile = getActiveProfile();
  if (!profile) throw new Error("No active learner profile.");
  if (!profile.completedLessons.includes(lessonId)) {
    updateActiveProfile({
      completedLessons: [...profile.completedLessons, lessonId],
      activities: [{ type: "lesson", lessonId, date: new Date().toISOString() }, ...(profile.activities || [])].slice(0, 50),
    });
  }
}

export function recordQuizResult(result) {
  const profile = getActiveProfile();
  if (!profile) throw new Error("No active learner profile.");
  updateActiveProfile({
    quizResults: [...(profile.quizResults || []), { ...result, date: new Date().toISOString() }],
    activities: [{ type: "quiz", lessonId: result.lessonId, score: result.percentage, date: new Date().toISOString() }, ...(profile.activities || [])].slice(0, 50),
  });
}
