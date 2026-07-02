export default function Profile() {
  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Profile</p>
        <h1 className="mt-2 text-3xl font-black text-ink">User preferences</h1>
        <p className="mt-2 max-w-2xl text-ink/65">
          Manage account details and preferred language settings.
        </p>
      </div>

      <form className="rounded-lg border border-ink/10 bg-white p-6 shadow-soft">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-bold text-ink">Full name</span>
            <input
              type="text"
              defaultValue="Hackathon User"
              className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold text-ink">Email</span>
            <input
              type="email"
              defaultValue="user@example.com"
              className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
            />
          </label>
          <label className="block">
            <span className="text-sm font-bold text-ink">Native language</span>
            <select className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3">
              <option>Marathi</option>
              <option>Hindi</option>
              <option>Tamil</option>
              <option>English</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-bold text-ink">Learning language</span>
            <select className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3">
              <option>English</option>
              <option>Hindi</option>
              <option>Marathi</option>
              <option>Tamil</option>
            </select>
          </label>
        </div>
        <button
          type="button"
          className="focus-ring mt-6 rounded-md bg-coral px-5 py-3 text-sm font-bold text-white hover:bg-coral/90"
        >
          Save Profile
        </button>
      </form>
    </section>
  );
}
