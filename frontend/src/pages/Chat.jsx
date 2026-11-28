import { useEffect, useRef, useState } from "react";
import { useAccount } from "../context/LearningContext.jsx";
import { answerAssistant } from "../services/assistant.js";
import { getActiveProfile, readState, updateActiveProfile } from "../services/storage.js";
import { PageHeading } from "../components/UI.jsx";

export default function Chat() {
  const { data: profile } = useAccount();
  const [messages, setMessages] = useState(() => profile?.chatHistory || []);
  const [input, setInput] = useState("");
  const end = useRef(null);
  useEffect(() => end.current?.scrollIntoView({ block: "nearest" }), [messages]);
  const send = (event) => {
    event.preventDefault();
    const text = input.trim();
    if (!text) return;
    const reply = answerAssistant(text, profile);
    const next = [...messages, { role: "user", text }, { role: "assistant", text: reply }];
    setMessages(next);
    updateActiveProfile({ chatHistory: next.slice(-100) });
    setInput("");
  };
  const clear = () => { setMessages([]); updateActiveProfile({ chatHistory: [] }); };
  return <>
    <PageHeading eyebrow="RULE-BASED LOCAL ASSISTANT" title="Let’s talk about it." description="A space to ask about vocabulary, grammar, lessons, and simple quiz practice. No generative AI service is used." />
    <section className="panel chat-panel" aria-label="Learning assistant conversation">
      <div className="chat-messages">{messages.length ? messages.map((message, index) => <article className={`chat-message ${message.role}`} key={index}><strong>{message.role === "user" ? "You" : "Assistant"}</strong><p>{message.text}</p></article>) : <p className="muted">Ask about greetings, a vocabulary meaning, or request a quiz question.</p>}<div ref={end} /></div>
      <form className="chat-compose" onSubmit={send}><label className="sr-only" htmlFor="assistant-input">Message</label><input id="assistant-input" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask a learning question…" /><button className="button" type="submit">Send</button><button className="button button-outline" type="button" onClick={clear}>Clear</button></form>
    </section>
  </>;
}
