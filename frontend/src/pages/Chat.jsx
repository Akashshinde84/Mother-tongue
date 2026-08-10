import { useEffect, useMemo, useRef, useState } from "react";
import { clearAuthSession, solveDoubt } from "../services/api";
import { createHistoryItem } from "../services/history";

const INITIAL_MESSAGES = [
  {
    id: 1,
    role: "assistant",
    text: "नमस्कार! मी तुमच्या शंकांचे सोप्या मराठीत उत्तर देऊ शकतो. तुम्ही आजचा अभ्यास विषय सांगून विचारा.",
  },
];

function TypingDots() {
  return (
    <div className="flex items-center gap-1">
      <span className="h-2 w-2 animate-bounce rounded-full bg-leaf/70 [animation-delay:-0.3s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-leaf/70 [animation-delay:-0.15s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-leaf/70" />
    </div>
  );
}

export default function Chat() {
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const canSend = useMemo(() => input.trim().length > 0, [input]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  async function handleSend(event) {
    event.preventDefault();

    const trimmed = input.trim();
    if (!trimmed) {
      return;
    }

    const userMessage = {
      id: Date.now(),
      role: "user",
      text: trimmed,
    };

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setIsTyping(true);

    try {
      const data = await solveDoubt(trimmed);

      const assistantMessage = {
        id: Date.now() + 1,
        role: "assistant",
        text: data?.answer || "मला उत्तर मिळाले नाही. कृपया पुन्हा विचारा.",
      };

      setMessages((current) => [...current, assistantMessage]);

      try {
        await createHistoryItem({
          item_type: "question",
          title: "Doubt answered",
          summary: trimmed,
          content: data?.answer || "",
        });
      } catch (historyError) {
        // A backend restart can invalidate users stored by the development-only
        // in-memory database. Do not discard a valid doubt-solver response.
        if (historyError?.status === 401) {
          clearAuthSession();
        }
      }
    } catch (error) {
      const fallbackMessage = {
        id: Date.now() + 2,
        role: "assistant",
        text: error.message || "मला उत्तर मिळाले नाही. कृपया पुन्हा विचारा.",
      };
      setMessages((current) => [...current, fallbackMessage]);
    } finally {
      setIsTyping(false);
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">AI Chat</p>
        <h1 className="mt-2 text-3xl font-black text-ink">Ask your doubt and get a simple answer</h1>
        <p className="mt-2 max-w-2xl text-ink/65">
          Type a question in Marathi or English and the assistant will reply in easy Marathi.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-soft">
        <div className="flex h-[520px] flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto bg-mist/50 p-4 sm:p-6">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm sm:max-w-[75%] ${
                    message.role === "user"
                      ? "bg-leaf text-white"
                      : "border border-ink/10 bg-white text-ink"
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-6">{message.text}</p>
                </div>
              </div>
            ))}

            {isTyping ? (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-ink/10 bg-white px-4 py-3 shadow-sm">
                  <TypingDots />
                </div>
              </div>
            ) : null}

            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSend} className="border-t border-ink/10 bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="तुमचा प्रश्न लिहा..."
                className="focus-ring flex-1 rounded-xl border border-ink/15 px-4 py-3"
              />
              <button
                type="submit"
                disabled={!canSend || isTyping}
                className="rounded-xl bg-leaf px-4 py-3 text-sm font-bold text-white transition hover:bg-leaf/90 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isTyping ? "Thinking..." : "Send"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
