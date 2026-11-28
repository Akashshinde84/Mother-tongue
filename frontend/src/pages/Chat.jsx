import { useEffect, useRef, useState } from "react";
import api from "../api/client.js";
import { errorMessage } from "../api/errors.js";
import { useAccount } from "../context/LearningContext.jsx";
import { Alert, PageHeading } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";
import AIToolNav from "../components/AIToolNav.jsx";
import AIUsageNotice from "../components/AIUsageNotice.jsx";
import useResource from "../hooks/useResource.js";
import Recommendations from "../components/Recommendations.jsx";
const starters = [
  "Help me introduce myself.",
  "Let’s practice a conversation at a café.",
  "How do I greet someone politely?",
];
export default function Chat() {
  const { data: user } = useAccount(),
    [messages, setMessages] = useState([]),
    [input, setInput] = useState(""),
    [loading, setLoading] = useState(false),
    [level, setLevel] = useState("beginner"),
    [error, setError] = useState("");
  const conversations = useResource('/api/ai/conversations?limit=20');
  const [selected, setSelected] = useState(undefined), [confirmDelete, setConfirmDelete] = useState(false), [historyBusy, setHistoryBusy] = useState(false), [conversation, setConversation] = useState(null);
  const storageKey = user?.id ? `chat-conversation:${user.id}` : null;
  const history = useResource(selected ? `/api/ai/conversations/${selected}` : null);
  useEffect(() => {
    if (!storageKey || !conversations.data || selected !== undefined) return;
    const saved = localStorage.getItem(storageKey);
    setSelected(saved === 'new' ? null : saved || conversations.data.items[0]?.id || null);
  }, [storageKey, conversations.data, selected]);
  useEffect(() => {
    if (storageKey && selected !== undefined) localStorage.setItem(storageKey, selected || 'new');
  }, [storageKey, selected]);
  useEffect(() => {
    if (!selected) {setMessages([]); setConversation(null); return;}
    if (history.data?.id === selected) {
      setConversation(history.data);
      setLevel(history.data.level || 'beginner');
      setMessages(history.data.turns.flatMap(turn => [{role: 'user', text: turn.message}, {role: 'assistant', text: turn.reply}]));
    }
  }, [selected, history.data]);
  const choose = id => {if (pending.current) return; setSelected(id);setMessages([]);setConversation(null);setError('');setInput('');setConfirmDelete(false);};
  const blocked = loading || historyBusy || selected === undefined || (!!selected && (history.loading || !conversation));
  async function removeConversation() {
    if (pending.current || !selected) return;
    pending.current = true; setHistoryBusy(true); setError('');
    try {await api.delete(`/api/ai/conversations/${selected}`); chooseAfterDelete(); conversations.retry();}
    catch (err) {setError(errorMessage(err));} finally {pending.current = false; setHistoryBusy(false);}
  }
  function chooseAfterDelete() {setSelected(null);setMessages([]);setConversation(null);setConfirmDelete(false);setInput('');}
  async function more() {
    if (pending.current || !conversations.data?.next_cursor) return;
    pending.current = true; setHistoryBusy(true);
    try {const {data} = await api.get(`/api/ai/conversations?limit=20&before=${conversations.data.next_cursor}`); conversations.setData({items: [...conversations.data.items, ...data.items], next_cursor: data.next_cursor});}
    catch (err) {setError(errorMessage(err));} finally {pending.current=false;setHistoryBusy(false);}
  }
  const pending = useRef(false),
    end = useRef(null),
    field = useRef(null);
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (messages.length)
      end.current?.scrollIntoView({
        block: "nearest",
      });
  }, [messages, loading]);
  const send = async (text = input) => {
    const message = text.trim();
    if (!message || message.length > 4000 || blocked || pending.current) return;
    pending.current = true;
    setLoading(true);
    setError("");
    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        text: message,
      },
    ]);
    setInput("");
    controller.current = new AbortController();
    try {
      const { data } = await api.post(
        "/api/ai/chat",
        {
          message,
          level,
          ...(selected ? {conversation_id: selected} : {}),
        },
        { signal: controller.current.signal, timeout: 130000 },
      );
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply,
        },
      ]);
      if (data.conversation_id && data.history_saved !== false) {
        setSelected(data.conversation_id);
        setConversation(prev => ({...(prev || {id: data.conversation_id, target_language: user?.target_language}), turn_count: (prev?.turn_count || 0) + 1}));
        conversations.retry();
      }
      if (data.history_saved === false)
        setError("Your reply is ready, but chat history could not be saved.");
    } catch (error) {
      if (controller.current.signal.aborted) return;
      setMessages((prev) => prev.slice(0, -1));
      setError(
        errorMessage(
          error,
          "Your tutor is unavailable right now. Please try again.",
        ),
      );
      setInput(message);
    } finally {
      pending.current = false;
      setLoading(false);
      field.current?.focus();
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="A LITTLE PRACTICE. A LITTLE MORE CONFIDENCE."
        title="Let’s talk about it."
        description="A space to try new words, ask questions, and find your voice."
      >
        <span className="badge">
          <Icon name="spark" size={14} />
          {user?.target_language
            ? `${conversation?.target_language || user.target_language} practice`
            : "AI language tutor"}
        </span>
      </PageHeading>
      <AIToolNav />
      <AIUsageNotice />
      <section className="panel conversation-controls" aria-label="Conversation history">
        <label htmlFor="conversation-select">Your conversations</label>
        <select id="conversation-select" value={selected || ''} onChange={e=>choose(e.target.value || null)} disabled={loading || historyBusy || conversations.loading}>
          <option value="">New conversation</option>
          {selected && !conversations.data?.items.some(item=>item.id===selected) && <option value={selected}>Selected conversation</option>}
          {conversations.data?.items.map(item=><option key={item.id} value={item.id}>{item.title} · {item.target_language}{item.recovered ? ' (recovered)' : ''}</option>)}
        </select>
        <button type="button" className="button button-outline" onClick={()=>choose(null)} disabled={loading || historyBusy}>New chat</button>
        {conversations.data?.next_cursor && <button type="button" className="text-button" onClick={more} disabled={loading || historyBusy}>Load older conversations</button>}
        {selected && <button type="button" className="text-button" onClick={()=>setConfirmDelete(true)} disabled={loading || historyBusy}>Delete conversation</button>}
        {confirmDelete && <div role="group" aria-label="Confirm conversation deletion"><p>Permanently remove this conversation's messages? This cannot be undone.</p><button type="button" className="button button-outline" onClick={removeConversation} disabled={historyBusy}>Confirm deletion</button><button type="button" className="text-button" onClick={()=>setConfirmDelete(false)}>Keep conversation</button></div>}
        <Alert onRetry={conversations.retry}>{conversations.error}</Alert><Alert onRetry={history.retry}>{history.error}</Alert>
        {selected && history.loading && <p role="status">Restoring conversation…</p>}
        {conversation && <p className="small muted">{conversation.target_language} conversation · {conversation.turn_count || 0} / 100 saved exchanges{conversation.timestamp_estimated ? ' · recovered timestamp estimated from record creation' : ''}</p>}
      </section>
      <div className="ai-level-control">
        <label htmlFor="chat-level">Learning level</label>
        <select
          id="chat-level"
          value={level}
          onChange={(event) => setLevel(event.target.value)}
          disabled={blocked}
        >
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>
      <div className="chat-layout">
        <section className="chat-panel panel">
          <header className="chat-header">
            <span className="tutor-avatar">
              <Icon name="spark" size={23} />
            </span>
            <div>
              <strong>Your AI tutor</strong>
              <span>Patient practice, at your pace</span>
            </div>
            <span className="chat-ai-label">AI ASSISTANT</span>
          </header>
          <div
            className="chat-messages"
            role="log"
            aria-label="Conversation with your AI tutor"
            aria-live="polite"
            aria-relevant="additions text"
          >
            {!messages.length ? (
              <div className="chat-welcome">
                <span className="chat-welcome-icon">
                  <Icon name="chat" size={42} />
                  <i>
                    <Icon name="spark" size={18} />
                  </i>
                </span>
                <h2>
                  Every conversation
                  <br />
                  starts with a little hello.
                </h2>
                <p>
                  {user?.target_language
                    ? `Let’s put your ${user.target_language} into practice.`
                    : "Ready to put your new words into practice?"}{" "}
                  Pick a starting point, or make it your own.
                </p>
                <div className="chat-starters">
                  {starters.map((text) => (
                    <button
                      type="button"
                      key={text}
                      onClick={() => send(text)}
                      disabled={blocked}
                    >
                      {text}
                      <Icon name="arrow" size={16} />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div className={`message message-${message.role}`} key={index}>
                  <span className="message-avatar">
                    {message.role === "user" ? (
                      <Icon name="user" size={17} />
                    ) : (
                      <Icon name="spark" size={17} />
                    )}
                  </span>
                  <div>
                    <span className="message-author">
                      {message.role === "user" ? "You" : "AI tutor"}
                    </span>
                    <p>{message.text}</p>
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="message message-assistant" role="status">
                <span className="message-avatar">
                  <Icon name="spark" size={17} />
                </span>
                <span className="typing-dots">
                  Your tutor is thinking<span>…</span>
                </span>
              </div>
            )}
            <div ref={end} />
          </div>
          <div className="chat-composer">
            <Alert>{error}</Alert>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                send();
              }}
            >
              <label htmlFor="chat-message" className="sr-only">
                Message your AI tutor
              </label>
              <textarea
                id="chat-message"
                ref={field}
                rows="2"
                maxLength={4000}
                placeholder="A new word, a question, a little hello…"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    send();
                  }
                }}
                disabled={blocked}
              />
              <button
                className="send-button"
                type="submit"
                disabled={blocked || !input.trim()}
                aria-label="Send message"
              >
                <Icon name="send" size={21} />
              </button>
            </form>
            <p>Enter to send · Shift + Enter for a new line</p>
          </div>
        </section>
        <aside className="chat-aside">
          <Recommendations/>
          <div className="panel">
            <span className="eyebrow">MAKE THE MOST OF PRACTICE</span>
            <h2>
              Curiosity is
              <br />a good teacher.
            </h2>
            <ul className="tutor-tips">
              <li>
                <Icon name="chat" />
                <div>
                  <strong>Keep it simple</strong>
                  <p>Short sentences are a great place to start.</p>
                </div>
              </li>
              <li>
                <Icon name="leaf" />
                <div>
                  <strong>Make room for mistakes</strong>
                  <p>Trying is how new words become familiar.</p>
                </div>
              </li>
              <li>
                <Icon name="book" />
                <div>
                  <strong>Bring a new word</strong>
                  <p>Use vocabulary from your latest lesson.</p>
                </div>
              </li>
            </ul>
          </div>
          <p className="small muted">
            AI can make mistakes. Check important explanations, and include any
            relevant details in each new message. Saved conversations remain until you delete them. Only the last three exchanges are used as context.
          </p>
        </aside>
      </div>
    </>
  );
}
