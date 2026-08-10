import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteHistoryItem, getHistoryItems } from "../services/history";

const quickActions = [
  { title: "Upload Notes", description: "Drop in class notes or documents to translate", icon: "📄", to: "/translator" },
  { title: "Translate", description: "Translate phrases instantly between languages", icon: "🌐", to: "/translator" },
  { title: "Explain", description: "Get simple explanations of tricky words", icon: "💡", to: "/explanation" },
  { title: "Chat", description: "Ask doubts and get simple answers", icon: "🎧", to: "/chat" },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [historyItems, setHistoryItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadHistory() {
      setLoading(true);
      try {
        const items = await getHistoryItems(10);
        setHistoryItems(items);
      } catch (error) {
        setMessage(error.message || "Unable to load history.");
      } finally {
        setLoading(false);
      }
    }

    loadHistory();
  }, []);

  async function handleDelete(itemId) {
    try {
      await deleteHistoryItem(itemId);
      setHistoryItems((current) => current.filter((item) => item.id !== itemId));
      setMessage("History item removed.");
    } catch (error) {
      setMessage(error.message || "Could not delete history item.");
    }
  }
  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-ink/10 bg-gradient-to-br from-leaf via-leaf/90 to-coral p-6 text-white shadow-soft">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-white/80">Welcome back</p>
        <h1 className="mt-2 text-3xl font-black">Your Mother Tongue Bridge is ready</h1>
        <p className="mt-3 max-w-2xl text-sm text-white/85 sm:text-base">
          Upload notes, translate content, hear pronunciation, and keep your learning history in one place.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {quickActions.map((action) => (
            <article key={action.title} className="rounded-xl border border-ink/10 bg-white p-5 shadow-soft">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-mist text-xl">
                {action.icon}
              </div>
              <h2 className="mt-4 text-lg font-bold text-ink">{action.title}</h2>
              <p className="mt-2 text-sm text-ink/65">{action.description}</p>
              <button
                type="button"
                onClick={() => navigate(action.to)}
                className="focus-ring mt-4 rounded-md bg-leaf px-3 py-2 text-sm font-semibold text-white transition hover:bg-leaf/90"
              >
                Open
              </button>
            </article>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-xl border border-ink/10 bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-ink">Recent History</h2>
            <button className="text-sm font-semibold text-leaf hover:text-leaf/80">View all</button>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              <div className="flex items-center justify-center rounded-lg border border-dashed border-ink/10 bg-mist/70 px-4 py-6 text-sm text-ink/65">
                Loading history...
              </div>
            ) : historyItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-ink/10 bg-mist/70 px-4 py-6 text-sm text-ink/65">
                No history yet. Start translating or explaining content to build your record.
              </div>
            ) : (
              historyItems.map((item) => (
                <div key={item.id} className="flex flex-col gap-2 rounded-lg border border-ink/10 bg-mist/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-ink">{item.title}</p>
                    <p className="text-sm text-ink/65">{item.summary}</p>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-ink/45">
                      {item.item_type}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="rounded-md border border-ink/15 bg-white px-3 py-2 text-sm font-semibold text-coral transition hover:bg-coral/10"
                  >
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>

          {message ? <p className="mt-3 text-sm text-ink/65">{message}</p> : null}
        </div>

        <div className="rounded-xl border border-ink/10 bg-white p-6 shadow-soft">
          <h2 className="text-xl font-bold text-ink">Profile Snapshot</h2>
          <div className="mt-5 rounded-lg bg-mist p-4">
            <p className="text-sm font-semibold text-ink/60">Active Language Pair</p>
            <p className="mt-2 text-lg font-black text-leaf">English → Spanish</p>
          </div>
          <div className="mt-4 rounded-lg border border-ink/10 p-4">
            <p className="text-sm font-semibold text-ink/60">Streak</p>
            <p className="mt-2 text-3xl font-black text-coral">7 days</p>
          </div>
        </div>
      </div>
    </section>
  );
}
