import test, { before, beforeEach, afterEach, after } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createServer } from "vite";
import { readFile } from "node:fs/promises";

// In-memory DOM tests, not browser screenshots or claims of live MongoDB data.
const dom = new JSDOM(
  '<!doctype html><html><body><div id="root"></div></body></html>',
  {
    url: "http://localhost/",
    pretendToBeVisual: true,
  },
);
for (const name of [
  "window",
  "document",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLTextAreaElement",
  "Event",
  "MouseEvent",
  "KeyboardEvent",
  "localStorage",
  "sessionStorage",
]) {
  globalThis[name] = dom.window[name];
}
Object.defineProperty(globalThis, "navigator", {
  value: dom.window.navigator,
  configurable: true,
});
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
window.scrollTo = () => {};
HTMLElement.prototype.scrollIntoView = () => {};
const { default: React, act } = await import("react");
const { createRoot } = await import("react-dom/client");
const { Simulate } = await import("react-dom/test-utils");
let server, App, api, root, requests, failProgress, failChat, delayedChat, chatRecords;
const lessonId = "111111111111111111111111";
const quizId = "222222222222222222222222";
const fixtureUser = {
  id: "333333333333333333333333",
  name: "Interface Tester",
  email: "interface@example.com",
  native_language: "English",
  target_language: "Spanish",
};
const fixtureLessons = [
  {
    id: lessonId,
    title: "Greetings & Introductions",
    language: "Spanish",
    level: "beginner",
    content: "Hola means hello. Me llamo introduces your name.",
    vocabulary: ["Hola", "Me llamo"],
    language_code: "es",
    objectives: ["Greet someone"],
    explanation: "Use Hola as a greeting.",
    examples: [{ text: "Hola, Ana", translation: "Hello, Ana" }],
    vocabulary_details: [{ term: "Hola", meaning: "Hello" }],
    exercises: [
      { id: "greeting", prompt: "Write hello in Spanish", hint: "One word" },
    ],
  },
  {
    id: "444444444444444444444444",
    title: "Everyday French",
    language: "French",
    level: "intermediate",
    content: "Words for everyday conversation.",
    vocabulary: ["Bonjour"],
  },
];
const token = () =>
  `header.${Buffer.from(JSON.stringify({ sub: fixtureUser.id, exp: Date.now() / 1000 + 3600 })).toString("base64url")}.signature`;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
    logLevel: "error",
  });
  App = (await server.ssrLoadModule("/src/App.jsx")).default;
  api = (await server.ssrLoadModule("/src/api/client.js")).default;
});
beforeEach(() => {
  delete window.SpeechRecognition;
  delete window.webkitSpeechRecognition;
  delete window.speechSynthesis;
  delete window.SpeechSynthesisUtterance;
  Object.defineProperty(window, 'isSecureContext', {configurable: true, value: false});
  requests = [];
  chatRecords = [];
  failProgress = false;
  failChat = false;
  delayedChat = null;
  localStorage.clear();
  sessionStorage.clear();
  api.defaults.adapter = async (config) => {
    const body = config.data ? JSON.parse(config.data) : undefined;
    requests.push({ url: config.url, method: config.method, body });
    let data;
    const url = new URL(config.url, "http://test");
    if (url.pathname === "/api/languages")
      data = {
        languages: ["English", "Spanish", "Hindi", "French"].map((name) => ({
          name,
          code: name.slice(0, 2),
          native_name: name,
        })),
        levels: ["beginner", "intermediate", "advanced"],
      };
    else if (config.url === "/api/auth/languages")
      data = { ...fixtureUser, ...body };
    else if (config.url === "/api/auth/me") data = fixtureUser;
    else if (config.url === "/api/auth/login")
      data = { access_token: token(), token_type: "bearer" };
    else if (config.url === "/api/auth/register") data = fixtureUser;
    else if (config.url === "/api/auth/logout")
      data = { message: "Logged out" };
    else if (url.pathname === "/api/lessons")
      data = fixtureLessons.filter(
        (l) =>
          (!url.searchParams.get("language") ||
            l.language === url.searchParams.get("language")) &&
          (!url.searchParams.get("level") ||
            l.level === url.searchParams.get("level")) &&
          (!url.searchParams.get("q") ||
            l.title
              .toLowerCase()
              .includes(url.searchParams.get("q").toLowerCase())),
      );
    else if (config.url === `/api/lessons/${lessonId}`)
      data = fixtureLessons[0];
    else if (config.url === `/api/lessons/${lessonId}/practice`)
      data = {
        correct: body.answer === "Hola",
        correct_answer: "Hola",
        explanation: "Hola is a greeting.",
      };
    else if (config.url === `/api/lessons/${lessonId}/complete`)
      data = { message: "Lesson marked complete" };
    else if (url.pathname === "/api/progress/me") {
      if (failProgress)
        throw {
          config,
          response: {
            status: 503,
            data: { detail: "Database temporarily unavailable" },
          },
        };
      data = {
        completed_lesson_ids: [lessonId],
        scoped_lessons_completed: 1,
        scoped_lessons_total: 2,
        level_progress: [
          { level: "beginner", total_lessons: 2, completed_lessons: 1 },
        ],
        lessons_completed: 1,
        quizzes_taken: 7,
        average_score: 83.25,
        percentage_quizzes_taken: 6,
        legacy_quizzes_taken: 1,
      };
    } else if (config.url === `/api/quizzes/${lessonId}`)
      data = {
        id: quizId,
        lesson_id: lessonId,
        questions: [
          { question: "Which word means hello?", options: ["Hola", "Adios"] },
          {
            question: "Which phrase introduces your name?",
            options: ["Buenos dias", "Me llamo"],
          },
        ],
      };
    else if (config.url === "/api/quizzes/submit")
      data = {
        score: 2,
        total: 2,
        percentage: 100,
        passed: true,
        review: [
          {
            question: "Which word means hello?",
            selected_answer: "Hola",
            correct_answer: "Hola",
            is_correct: true,
            explanation: "Post-submission explanation.",
          },
        ],
      };
    else if (url.pathname === "/api/ai/conversations") data = {items: chatRecords.map(c=>({...c, turns: undefined})), next_cursor: null};
    else if (url.pathname.startsWith("/api/ai/conversations/")) {
      const id = url.pathname.split('/').at(-1);
      const record = chatRecords.find(c=>c.id===id);
      if (!record) throw {config, response: {status: 404, data: {detail: "Conversation not found"}}};
      if (config.method === "delete") {chatRecords = chatRecords.filter(c=>c.id!==id); data = {message: "Conversation deleted"};}
      else data = {...record, turns: [...record.turns]};
    }
    else if (config.url === "/api/ai/recommendations") data = {target_language: "Spanish", recommendations: [{lesson_id: lessonId, title: "Greetings & Introductions", reason: "Review your saved quiz performance."}]};
    else if (config.url === "/api/ai/capabilities")
      data = {
        configured: true,
        requests_per_minute: 10,
        requests_per_day: 100,
        message: "Configuration present; live access unverified.",
      };
    else if (config.url === "/api/ai/translate")
      data = { translation: "Hola, mundo." };
    else if (config.url === "/api/ai/grammar")
      data = {
        corrected_text: "I am learning.",
        explanation: "Use am with I.",
        result: "Corrected: I am learning.",
      };
    else if (config.url === "/api/ai/chat") {
      if (failChat)
        throw {
          config,
          response: {
            status: 503,
            data: { detail: "Tutor temporarily unavailable" },
          },
        };
      if (delayedChat) await delayedChat;
      const id = body.conversation_id || String(chatRecords.length + 5).repeat(24).slice(0,24);
      let record = chatRecords.find(c=>c.id===id);
      if (!record) {record = {id, title: body.message, target_language: "Spanish", level: body.level, turn_count: 0, turns: []}; chatRecords.unshift(record);}
      record.turns.push({message: body.message, reply: "Synthetic tutor response from the test adapter.", created_at: "2026-11-07T00:00:00Z"});
      record.turn_count++;
      data = {reply: "Synthetic tutor response from the test adapter.", conversation_id: id, history_saved: true};
    } else throw Error(`Unexpected test request: ${config.url}`);
    return { config, data, status: 200, statusText: "OK", headers: {} };
  };
});
afterEach(async () => {
  if (root) await act(async () => root.unmount());
  root = null;
});
after(async () => {
  await server?.close();
  dom.window.close();
});

async function mount(path, authenticated = false) {
  window.history.replaceState({}, "", path);
  if (authenticated) localStorage.setItem("token", token());
  root = createRoot(document.getElementById("root"));
  await act(async () => {
    root.render(React.createElement(App));
    await new Promise((resolve) => setTimeout(resolve, 15));
  });
  await settle();
}
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}
const text = () => document.body.textContent;
const button = (label) =>
  [...document.querySelectorAll("button")].find(
    (item) =>
      item.textContent.trim() === label ||
      item.getAttribute("aria-label") === label,
  );
const link = (label) =>
  [...document.querySelectorAll("a")].find(
    (item) => item.textContent.trim() === label,
  );
async function click(element) {
  assert.ok(element, "Expected control exists");
  await act(async () => {
    element.click();
  });
  await settle();
}
async function change(id, value) {
  const element = document.getElementById(id);
  assert.ok(element, `Expected field ${id}`);
  await act(async () => Simulate.change(element, { target: { value } }));
}
async function submit(form = document.querySelector("form")) {
  await act(async () => Simulate.submit(form));
  await settle();
}

test("landing navigation, protected redirect, and accessible registration constraints", async () => {
  await mount("/");
  assert.match(text(), /A new language/);
  assert.equal(document.querySelector("h1").getAttribute("tabindex"), "-1");
  await click(link("Start learning"));
  assert.equal(window.location.pathname, "/register");
  assert.equal(document.querySelectorAll("input").length, 3);
  for (const input of document.querySelectorAll("input")) {
    assert.ok(input.labels.length > 0, `${input.id} has an associated label`);
    assert.equal(input.required, true);
  }
  assert.equal(document.getElementById("register-password").minLength, 12);
  assert.equal(document.querySelector("form").checkValidity(), false);
  await click(link("Log in"));
  assert.equal(window.location.pathname, "/login");
});

test("registration and login preserve API contracts and show success", async () => {
  await mount("/register");
  await change("register-name", "Synthetic New Learner");
  await change("register-email", "synthetic@example.com");
  await change("register-password", "test-only-password");
  await change("native-language", "English");
  await change("target-language", "Spanish");
  await submit();
  const registration = requests.find(
    (item) => item.url === "/api/auth/register",
  );
  assert.deepEqual(Object.keys(registration.body).sort(), [
    "email",
    "name",
    "native_language",
    "password",
    "target_language",
  ]);
  assert.equal(window.location.pathname, "/login");
  assert.match(text(), /Your account is ready/);
  await change("login-email", fixtureUser.email);
  await change("login-password", "test-only-password");
  await click(button("Show password"));
  assert.equal(document.getElementById("login-password").type, "text");
  await submit();
  assert.equal(window.location.pathname, "/dashboard");
  assert.ok(localStorage.getItem("token"));
  assert.match(text(), /Good to see you, Interface/);
});

test("validation errors are readable and re-enable forms", async () => {
  await mount("/login");
  api.defaults.adapter = async (config) => {
    throw {
      config,
      response: {
        status: 422,
        data: { errors: [{ field: "body.email", message: "Invalid email" }] },
      },
    };
  };
  await change("login-email", "invalid@example.com");
  await change("login-password", "synthetic");
  await submit();
  assert.match(
    document.querySelector('[role="alert"]').textContent,
    /body.email: Invalid email/,
  );
  assert.equal(button("Continue learning").disabled, false);
});

test("dashboard uses API values rather than demo statistics", async () => {
  await mount("/dashboard", true);
  assert.equal(document.querySelectorAll(".stat-card").length, 3);
  assert.deepEqual(
    [...document.querySelectorAll(".stat-value")].map(
      (item) => item.textContent,
    ),
    ["1", "7", "83.25%"],
  );
  assert.equal(
    document
      .querySelector('[role="progressbar"]')
      .getAttribute("aria-valuenow"),
    "50",
  );
  assert.match(text(), /earlier quiz attempts are preserved/);
  assert.equal(
    document.querySelectorAll(".dashboard-courses .course-card").length,
    1,
  );
});

test("dashboard outage has a retry state and no invented statistics", async () => {
  failProgress = true;
  await mount("/dashboard", true);
  assert.match(text(), /Database temporarily unavailable/);
  assert.equal(document.querySelectorAll(".stat-card").length, 0);
  failProgress = false;
  await click(button("Try again"));
  assert.equal(document.querySelectorAll(".stat-card").length, 3);
});

test("lesson search/filter/empty states use API lessons and clear correctly", async () => {
  await mount("/lessons", true);
  assert.equal(document.querySelectorAll(".course-card").length, 1);
  await change("language-filter", "French");
  assert.equal(document.querySelectorAll(".course-card").length, 1);
  assert.match(text(), /Everyday French/);
  await change("lesson-search", "no-result-fixture");
  assert.match(text(), /No lessons match this learning path/);
  await click(button("Show all lessons"));
  assert.equal(document.querySelectorAll(".course-card").length, 2);
});

test("lesson completion leads into an accessible interactive quiz and real result", async () => {
  await mount(`/lessons/${lessonId}`, true);
  assert.match(text(), /Hola means hello/);
  await click(button("Complete lesson & take quiz"));
  assert.ok(
    requests.some(
      (item) =>
        item.url === `/api/lessons/${lessonId}/complete` &&
        item.method === "post",
    ),
  );
  assert.equal(window.location.pathname, `/quiz/${lessonId}`);
  assert.equal(
    document.querySelector("legend").textContent,
    "Which word means hello?",
  );
  assert.doesNotMatch(text(), /Post-submission explanation/);
  assert.equal(button("Next question").disabled, true);
  await click(document.querySelector('input[type="radio"][value="0"]'));
  assert.equal(button("Next question").disabled, false);
  await click(button("Next question"));
  await click(document.querySelector('input[type="radio"][value="1"]'));
  await click(button("Submit my answers"));
  const first = requests.find((item) => item.url === "/api/quizzes/submit");
  assert.deepEqual(first.body.answers, [0, 1]);
  assert.match(first.body.submission_id, /^[a-f0-9]{32}$/);
  assert.match(text(), /100%/);
  assert.match(text(), /You passed this quiz/);
  assert.match(text(), /Post-submission explanation/);
  await click(button("Start a new attempt"));
  await click(document.querySelector('input[type="radio"][value="0"]'));
  await click(button("Next question"));
  await click(document.querySelector('input[type="radio"][value="1"]'));
  await click(button("Submit my answers"));
  const attempts = requests.filter(
    (item) => item.url === "/api/quizzes/submit",
  );
  assert.notEqual(
    attempts[0].body.submission_id,
    attempts[1].body.submission_id,
  );
});

test("chat pending state prevents overlapping sends and uses the tutor API", async () => {
  await mount("/chat", true);
  let resolveChat;
  delayedChat = new Promise((resolve) => {
    resolveChat = resolve;
  });
  await change("chat-message", "Synthetic practice message");
  await submit();
  assert.equal(button("Send message").disabled, true);
  assert.equal(document.getElementById("chat-message").disabled, true);
  assert.equal(
    requests.filter((item) => item.url === "/api/ai/chat").length,
    1,
  );
  await act(async () => resolveChat());
  await settle();
  assert.match(
    document.querySelector('[role="log"]').textContent,
    /Synthetic tutor response/,
  );
  assert.equal(document.getElementById("chat-message").disabled, false);
});

test("chat failure restores the draft and exposes an actionable error", async () => {
  failChat = true;
  await mount("/chat", true);
  await change("chat-message", "Keep this synthetic draft");
  await submit();
  assert.match(text(), /Tutor temporarily unavailable/);
  assert.equal(
    document.getElementById("chat-message").value,
    "Keep this synthetic draft",
  );
});

test("profile shows real account values and saves browser-only preferences", async () => {
  await mount("/profile", true);
  assert.match(text(), /interface@example.com/);
  assert.match(text(), /Name, email, and password changes are not available/);
  const checkbox = document.querySelector('input[type="checkbox"]');
  await click(checkbox);
  await submit(document.querySelector(".preferences-panel form"));
  assert.equal(
    JSON.parse(localStorage.getItem("learning-preferences")).largeText,
    true,
  );
  assert.equal(document.documentElement.dataset.largeText, "true");
  assert.match(text(), /saved on this browser/);
  assert.equal(
    requests.some((item) => ["patch", "put"].includes(item.method)),
    false,
  );
});

test("mobile disclosure has expanded state, closes with Escape, and preserves keyboard focus", async () => {
  await mount("/dashboard", true);
  await click(button("Open navigation"));
  assert.equal(
    button("Close navigation").getAttribute("aria-expanded"),
    "true",
  );
  await act(async () =>
    document
      .querySelector(".app-layout")
      .dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      ),
  );
  assert.equal(
    button("Open navigation").getAttribute("aria-expanded"),
    "false",
  );
  assert.equal(document.activeElement, button("Open navigation"));
  await click(document.querySelector('a.nav-item[href="/chat"]'));
  assert.equal(window.location.pathname, "/chat");
  await click(link("My profile"));
  assert.equal(window.location.pathname, "/profile");
});

test("responsive styles cover mobile/tablet and isolate radio controls from text inputs", async () => {
  const css = await readFile(
    new URL("../src/styles/responsive.css", import.meta.url),
    "utf8",
  );
  const base = await readFile(
    new URL("../src/styles/base.css", import.meta.url),
    "utf8",
  );
  const learning = await readFile(
    new URL("../src/styles/learning.css", import.meta.url),
    "utf8",
  );
  for (const width of [480, 760, 980, 1190])
    assert.match(css, new RegExp(`max-width:\\s*${width}px`));
  const normalize = (value) => value.replace(/\s+/g, "").replaceAll('"', "");
  assert.match(
    normalize(base),
    /input:not\(\[type=radio\]\):not\(\[type=checkbox\]\)/,
  );
  assert.match(
    normalize(learning),
    /input\[type=radio\]\{width:18px;height:18px/,
  );
  assert.ok(css.includes("prefers-reduced-motion"));
});

test("unauthenticated functional routes redirect to login", async () => {
  await mount("/dashboard");
  assert.equal(window.location.pathname, "/login");
  assert.equal(
    requests.some((item) => item.url === "/api/auth/me"),
    false,
  );
});

test("practice checks answers on the server without completing the lesson", async () => {
  await mount(`/lessons/${lessonId}`, true);
  assert.match(text(), /Examples in context/);
  assert.equal(document.querySelector(".practice-feedback"), null);
  await change("practice-greeting", "Hola");
  await submit(document.querySelector(".practice-exercise"));
  assert.match(
    document.querySelector(".practice-feedback").textContent,
    /Correct!.*Answer: Hola/,
  );
  assert.ok(
    requests.some(
      (r) => r.url.endsWith("/practice") && r.body.answer === "Hola",
    ),
  );
  assert.equal(
    requests.some((r) => r.url.endsWith("/complete")),
    false,
  );
});

test("language settings patch only changes and update the shared account", async () => {
  await mount("/profile", true);
  await change("profile-target", "Hindi");
  await submit(document.querySelector(".language-settings"));
  const request = requests.find((r) => r.url === "/api/auth/languages");
  assert.deepEqual(request.body, { target_language: "Hindi" });
  assert.match(text(), /Language choices saved/);
  assert.match(text(), /Learning Hindi/);
});

test("level and completed filters use scoped API data", async () => {
  await mount("/lessons", true);
  await change("level-filter", "advanced");
  assert.equal(document.querySelectorAll(".course-card").length, 0);
  assert.ok(requests.some((r) => r.url.includes("level=advanced")));
  await change("level-filter", "beginner");
  await click(document.querySelector(".completed-filter input"));
  assert.equal(document.querySelectorAll(".course-card").length, 1);
  assert.match(document.querySelector(".course-card").textContent, /Completed/);
});

test("translation source/target selections, copy, and stale-result clearing", async () => {
  let copied = "";
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (value) => {
        copied = value;
      },
    },
  });
  await mount("/translate", true);
  assert.equal(document.getElementById("ai-target").value, "Spanish");
  assert.equal(button("Translate text").disabled, true);
  await change("ai-source", "English");
  await change("ai-target", "Hindi");
  await change("ai-text", "Hello, world.");
  await submit();
  assert.deepEqual(requests.find((r) => r.url === "/api/ai/translate").body, {
    text: "Hello, world.",
    source_language: "English",
    target_language: "Hindi",
  });
  assert.match(
    document.querySelector(".ai-result-text").textContent,
    /Hola, mundo/,
  );
  await click(button("Copy translation"));
  assert.equal(copied, "Hola, mundo.");
  assert.match(text(), /Copied to clipboard/);
  await change("ai-text", "Changed text");
  assert.equal(document.querySelector(".ai-result-text"), null);
  assert.equal(document.getElementById("ai-text").maxLength, 4000);
});

test("grammar shows separate correction/explanation and handles clipboard failure", async () => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async () => {
        throw Error("denied");
      },
    },
  });
  await mount("/grammar", true);
  await change("ai-target", "English");
  await change("ai-level", "intermediate");
  await change("ai-text", "I is learning.");
  await submit();
  assert.match(
    document.querySelector(".ai-result-text").textContent,
    /I am learning/,
  );
  assert.match(text(), /Use am with I/);
  assert.deepEqual(requests.find((r) => r.url === "/api/ai/grammar").body, {
    text: "I is learning.",
    language: "English",
    level: "intermediate",
  });
  await click(button("Copy correction"));
  assert.match(text(), /Select and copy the text manually/);
  await click(link("Translate"));
  assert.equal(window.location.pathname, "/translate");
  assert.equal(document.getElementById("ai-text").value, "");
});

test("writing pending guard blocks duplicate submissions and errors retain the draft", async () => {
  await mount("/translate", true);
  const adapter = api.defaults.adapter;
  let release;
  const wait = new Promise((resolve) => {
    release = resolve;
  });
  api.defaults.adapter = async (config) => {
    if (config.url === "/api/ai/translate") {
      requests.push({ url: config.url, method: config.method });
      await wait;
      throw {
        config,
        response: {
          status: 429,
          data: { detail: "AI request limit reached. Please wait." },
        },
      };
    }
    return adapter(config);
  };
  await change("ai-text", "Preserve my draft");
  await submit();
  assert.equal(document.querySelector("fieldset").disabled, true);
  assert.match(text(), /Working on your text/);
  await submit();
  assert.equal(requests.filter((r) => r.url === "/api/ai/translate").length, 1);
  await act(async () => release());
  await settle();
  assert.match(text(), /AI request limit reached/);
  assert.equal(document.getElementById("ai-text").value, "Preserve my draft");
  assert.equal(button("Translate text").disabled, false);
});

test("tutor level and owned conversation ID are sent instead of browser history", async () => {
  await mount("/chat", true);
  await change("chat-level", "advanced");
  await change("chat-message", "First message");
  await submit();
  await change("chat-message", "Follow-up");
  await submit();
  const calls = requests.filter((r) => r.url === "/api/ai/chat");
  assert.equal(calls[1].body.level, "advanced");
  assert.equal(calls[1].body.history, undefined);
  assert.equal(calls[1].body.conversation_id, chatRecords[0].id);
});

test("new AI pages require an authenticated session", async () => {
  await mount("/grammar");
  assert.equal(window.location.pathname, "/login");
  assert.equal(
    requests.some((r) => r.url.startsWith("/api/ai/")),
    false,
  );
});


test("chat restores after remount, supports selection, and starts a clean new draft", async () => {
  await mount("/chat", true);
  await change("chat-message", "Persist my message");
  await submit();
  const id = chatRecords[0].id;
  assert.equal(localStorage.getItem(`chat-conversation:${fixtureUser.id}`), id);
  await act(async () => root.unmount()); root = null;
  await mount("/chat", true);
  assert.match(document.querySelector('[role="log"]').textContent, /Persist my message/);
  await click(button("New chat"));
  assert.doesNotMatch(document.querySelector('[role="log"]').textContent, /Persist my message/);
  assert.equal(document.getElementById("chat-message").value, "");
  await change("conversation-select", id);
  await settle();
  assert.match(document.querySelector('[role="log"]').textContent, /Persist my message/);
});

test("conversation deletion requires explicit confirmation and removes restored content", async () => {
  chatRecords = [{id: '777777777777777777777777', title: 'Old chat', target_language: 'Spanish', level: 'beginner', turn_count: 1, turns: [{message: 'Private old message', reply: 'Saved reply'}]}];
  await mount("/chat", true);
  await click(button("Delete conversation"));
  assert.equal(requests.some(r=>r.method==='delete'), false);
  await click(button("Keep conversation"));
  assert.match(text(), /Private old message/);
  await click(button("Delete conversation"));
  await click(button("Confirm deletion"));
  assert.equal(chatRecords.length, 0);
  assert.doesNotMatch(document.querySelector('[role="log"]').textContent, /Private old message/);
  assert.equal(localStorage.getItem(`chat-conversation:${fixtureUser.id}`), 'new');
});

test("dashboard and tutor show server-derived recommendation reasons", async () => {
  await mount("/dashboard", true);
  assert.match(document.querySelector('.recommendations').textContent, /Review your saved quiz performance/);
});


function mockSpeech({prefixed = false, secure = true, voices = [{name: 'Spanish voice', lang: 'es-ES'}]} = {}) {
  Object.defineProperty(window, 'isSecureContext', {configurable: true, value: secure});
  const spoken = [], cancelled = [], recognitions = [], listeners = new Map();
  let currentVoices = voices;
  window.speechSynthesis = {getVoices: () => currentVoices, speak: utterance => spoken.push(utterance), cancel: () => cancelled.push(true), addEventListener: (event, fn) => listeners.set(event,fn), removeEventListener: event => listeners.delete(event)};
  window.SpeechSynthesisUtterance = class {constructor(text) {this.text=text;}};
  class Recognition {
    constructor() {recognitions.push(this); this.aborted=false;}
    start() {this.onstart?.();}
    abort() {this.aborted=true;}
    finish(text) {this.onresult?.({results: [Object.assign([{transcript: text}], {isFinal: true})]}); this.onend?.();}
  }
  window[prefixed ? 'webkitSpeechRecognition' : 'SpeechRecognition'] = Recognition;
  return {spoken, cancelled, recognitions, listeners, updateVoices: values => {currentVoices=values;listeners.get('voiceschanged')?.();}};
}

test('voice enhancement gracefully degrades without browser speech features', async () => {
  await mount(`/lessons/${lessonId}`, true);
  assert.match(text(), /Speech playback is not supported/);
  assert.match(text(), /Speech recognition is not supported/);
  assert.equal(button('Start speaking').disabled, true);
  assert.equal(button('Complete lesson & take quiz').disabled, false);
  assert.match(text(), /does not measure phonetic accuracy/);
  assert.match(text(), /does not record, upload, or save/);
});

test('supported voice playback uses target language, updates voices, and cancels on navigation', async () => {
  const speech = mockSpeech({voices: []});
  await mount(`/lessons/${lessonId}`, true);
  assert.equal(button('Listen / replay: Hola, Ana').disabled, true);
  await act(async () => speech.updateVoices([{name: 'Spanish', lang: 'es-MX'}, {name: 'English', lang: 'en-US'}]));
  await click(button('Listen / replay: Hola, Ana'));
  assert.equal(speech.spoken[0].text, 'Hola, Ana');
  assert.equal(speech.spoken[0].lang, 'es-MX');
  await click(button('Stop playback'));
  assert.equal(speech.cancelled.length, 1);
  const slow = document.querySelector('.voice-slow input');
  await click(slow);
  await click(button('Listen / replay: Hola, Ana'));
  assert.equal(speech.spoken[1].rate, .8);
  await click(link('Back to courses & lessons'));
  assert.equal(speech.cancelled.length, 2);
  assert.equal(speech.listeners.size, 0);
});

test('recognition transcribes with the lesson locale, compares words, retries and stays unscored', async () => {
  const speech = mockSpeech({prefixed: true});
  await mount(`/lessons/${lessonId}`, true);
  assert.equal(speech.recognitions.length, 0, 'No automatic microphone access');
  await click(button('Start speaking'));
  assert.equal(speech.recognitions.length, 1);
  assert.equal(speech.recognitions[0].lang, 'es-ES');
  assert.equal(button('Start speaking').disabled, true);
  assert.equal(button('Listen / replay: Hola, Ana').disabled, true);
  await act(async () => speech.recognitions[0].finish('Hola'));
  assert.match(document.querySelector('.voice-feedback').textContent, /Matching words in order: 1 of 2/);
  assert.match(document.querySelector('.voice-feedback').textContent, /Missing or out of order: ana/);
  await click(button('Retry speaking'));
  await act(async () => speech.recognitions[1].finish('HOLA, ANA!'));
  assert.match(document.querySelector('.voice-feedback').textContent, /Matching words in order: 2 of 2/);
  assert.equal(requests.some(r => r.method === 'post'), false);
});

test('permission failure is readable, listening can be cancelled, and stale callbacks are ignored', async () => {
  const speech = mockSpeech();
  await mount(`/lessons/${lessonId}`, true);
  await click(button('Start speaking'));
  await act(async () => speech.recognitions[0].onerror({error: 'not-allowed', message: 'private browser internals'}));
  assert.match(text(), /Microphone permission was denied/);
  assert.doesNotMatch(text(), /private browser internals/);
  assert.equal(button('Start speaking').disabled, false);
  await click(button('Start speaking'));
  const stale = speech.recognitions[1].onresult;
  await click(button('Cancel listening'));
  assert.equal(speech.recognitions[1].aborted, true);
  await act(async () => stale({results: [Object.assign([{transcript: 'stale'}], {isFinal: true})]}));
  assert.equal(document.querySelector('.voice-feedback'), null);
});

test('insecure pages block microphone, mismatched voices never default to another language', async () => {
  const speech = mockSpeech({secure: false, voices: [{lang: 'en-US'}]});
  await mount(`/lessons/${lessonId}`, true);
  assert.equal(button('Start speaking').disabled, true);
  assert.equal(button('Listen / replay: Hola, Ana').disabled, true);
  assert.match(text(), /needs HTTPS or localhost/);
  assert.match(text(), /No matching language voice/);
  assert.equal(speech.recognitions.length, 0);
});

test('recognition startup failure and route cleanup leave written learning available', async () => {
  const speech = mockSpeech();
  await mount(`/lessons/${lessonId}`, true);
  window.SpeechRecognition.prototype.start = () => {throw Error('device failure');};
  await click(button('Start speaking'));
  assert.match(text(), /Could not start the microphone/);
  assert.equal(button('Complete lesson & take quiz').disabled, false);
  window.SpeechRecognition.prototype.start = function() {this.onstart?.();};
  await click(button('Start speaking'));
  const latest = speech.recognitions.at(-1);
  await click(link('Back to courses & lessons'));
  assert.equal(latest.aborted, true);
  assert.equal(latest.onresult, null);
});


test('microphone deadline releases capture and permits another attempt', async () => {
  const speech = mockSpeech();
  let deadline;
  const original = globalThis.setTimeout;
  globalThis.setTimeout = (fn, delay, ...args) => {
    if (delay === 20000) {deadline=fn;return original(()=>{}, delay);}
    return original(fn, delay, ...args);
  };
  try {
    await mount(`/lessons/${lessonId}`, true);
    await click(button('Start speaking'));
    assert.equal(typeof deadline, 'function');
    await act(async () => deadline());
    assert.equal(speech.recognitions[0].aborted, true);
    assert.match(text(), /Listening timed out after 20 seconds/);
    assert.equal(button('Start speaking').disabled, false);
  } finally {globalThis.setTimeout=original;}
});

test('speech playback errors leave text and microphone controls usable', async () => {
  const speech = mockSpeech();
  await mount(`/lessons/${lessonId}`, true);
  await click(button('Listen / replay: Hola, Ana'));
  await act(async () => speech.spoken[0].onerror({error: 'synthesis-failed'}));
  assert.match(text(), /Audio playback failed/);
  assert.equal(button('Stop playback').disabled, true);
  assert.equal(button('Start speaking').disabled, false);
  assert.equal(button('Complete lesson & take quiz').disabled, false);
});


test('unexpected component errors show a recoverable accessible screen without raw details', async () => {
  const Boundary = (await server.ssrLoadModule('/src/components/ErrorBoundary.jsx')).default;
  function Broken() {throw Error('synthetic-private-render-detail');}
  const previous = console.error;
  console.error = () => {};
  try {
    root = createRoot(document.getElementById('root'));
    await act(async () => root.render(React.createElement(Boundary, null, React.createElement(Broken))));
    assert.match(document.querySelector('[role="alert"]').textContent, /could not be displayed/);
    assert.doesNotMatch(text(), /synthetic-private-render-detail/);
    assert.ok(button('Reload application'));
  } finally {console.error = previous;}
});
