const stats = [
  { label: "Saved Phrases", value: "128" },
  { label: "Languages Used", value: "6" },
  { label: "Translations Today", value: "24" },
];

export default function Dashboard() {
  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Dashboard</p>
        <h1 className="mt-2 text-3xl font-black text-ink">Your language bridge</h1>
        <p className="mt-2 max-w-2xl text-ink/65">
          Track recent translation activity, language preferences, and saved phrases from one
          focused workspace.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <article key={stat.label} className="rounded-lg border border-ink/10 bg-white p-5 shadow-soft">
            <p className="text-sm font-semibold text-ink/60">{stat.label}</p>
            <p className="mt-3 text-3xl font-black text-leaf">{stat.value}</p>
          </article>
        ))}
      </div>

      <div className="rounded-lg border border-ink/10 bg-white p-6 shadow-soft">
        <h2 className="text-xl font-bold text-ink">Recent activity</h2>
        <div className="mt-4 divide-y divide-ink/10">
          {["Translated a travel phrase to Hindi", "Saved a Marathi greeting", "Updated preferred language to Tamil"].map(
            (item) => (
              <p key={item} className="py-3 text-sm font-medium text-ink/70">
                {item}
              </p>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
