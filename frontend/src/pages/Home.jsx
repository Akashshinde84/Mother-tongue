import { Link } from "react-router-dom";

export default function Home() {
  return (
    <section className="mx-auto grid min-h-[calc(100vh-145px)] max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.22em] text-coral">
          Hackathon Project
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-black leading-tight text-ink sm:text-5xl lg:text-6xl">
          Mother Tongue Bridge
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-ink/70">
          A practical language bridge for real conversations, designed to help users translate,
          save, and revisit meaningful phrases across languages.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/translator"
            className="focus-ring rounded-md bg-leaf px-5 py-3 text-center text-sm font-bold text-white shadow-sm hover:bg-leaf/90"
          >
            Open Translator
          </Link>
          <Link
            to="/register"
            className="focus-ring rounded-md border border-ink/15 bg-white px-5 py-3 text-center text-sm font-bold text-ink hover:border-leaf/40"
          >
            Create Account
          </Link>
        </div>
      </div>

      <div className="rounded-lg border border-ink/10 bg-white p-6 shadow-soft">
        <div className="grid gap-4">
          {[
            ["English", "How are you feeling today?"],
            ["Hindi", "Aaj aap kaisa mehsoos kar rahe hain?"],
            ["Marathi", "Aaj tumhala kase vatate?"],
          ].map(([language, phrase]) => (
            <div key={language} className="rounded-md border border-ink/10 bg-mist p-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-leaf">{language}</p>
              <p className="mt-2 text-lg font-semibold text-ink">{phrase}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
