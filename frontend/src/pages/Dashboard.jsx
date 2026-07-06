const quickActions = [
  { title: "Upload Notes", description: "Drop in class notes or documents to translate", icon: "📄" },
  { title: "Translate", description: "Translate phrases instantly between languages", icon: "🌐" },
  { title: "Explain", description: "Get simple explanations of tricky words", icon: "💡" },
  { title: "Voice", description: "Hear translations spoken aloud", icon: "🎧" },
];

const historyItems = [
  { text: "Translated a travel phrase to Hindi", time: "10 mins ago" },
  { text: "Saved a Marathi greeting for later", time: "1 hour ago" },
  { text: "Reviewed pronunciation for Tamil", time: "Yesterday" },
];

export default function Dashboard() {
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
            <button className="focus-ring mt-4 rounded-md bg-leaf px-3 py-2 text-sm font-semibold text-white transition hover:bg-leaf/90">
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
            {historyItems.map((item) => (
              <div key={item.text} className="flex items-center justify-between rounded-lg border border-ink/10 bg-mist/70 px-4 py-3">
                <p className="text-sm font-medium text-ink/75">{item.text}</p>
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-ink/45">
                  {item.time}
                </span>
              </div>
            ))}
          </div>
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
