export default function Translator() {
  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Translator</p>
        <h1 className="mt-2 text-3xl font-black text-ink">Translate a phrase</h1>
        <p className="mt-2 max-w-2xl text-ink/65">
          This screen is ready for the FastAPI translation endpoint when the backend is connected.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-ink/10 bg-white p-6 shadow-soft">
          <label className="block">
            <span className="text-sm font-bold text-ink">Source language</span>
            <select className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3">
              <option>English</option>
              <option>Hindi</option>
              <option>Marathi</option>
              <option>Tamil</option>
            </select>
          </label>
          <label className="mt-4 block">
            <span className="text-sm font-bold text-ink">Text to translate</span>
            <textarea
              rows="8"
              placeholder="Type a phrase..."
              className="focus-ring mt-2 w-full resize-none rounded-md border border-ink/15 px-4 py-3"
            />
          </label>
        </div>

        <div className="rounded-lg border border-ink/10 bg-white p-6 shadow-soft">
          <label className="block">
            <span className="text-sm font-bold text-ink">Target language</span>
            <select className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3">
              <option>Hindi</option>
              <option>English</option>
              <option>Marathi</option>
              <option>Tamil</option>
            </select>
          </label>
          <div className="mt-4 rounded-md border border-dashed border-leaf/35 bg-mist p-4">
            <p className="text-sm font-bold text-ink">Translation output</p>
            <p className="mt-3 min-h-40 text-ink/65">
              Your translated phrase will appear here after API integration.
            </p>
          </div>
          <button
            type="button"
            className="focus-ring mt-4 w-full rounded-md bg-leaf px-4 py-3 text-sm font-bold text-white hover:bg-leaf/90"
          >
            Translate
          </button>
        </div>
      </div>
    </section>
  );
}
