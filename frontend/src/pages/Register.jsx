import { Link } from "react-router-dom";

export default function Register() {
  return (
    <section className="mx-auto grid min-h-[calc(100vh-145px)] max-w-md place-items-center px-4 py-12">
      <div className="w-full rounded-lg border border-ink/10 bg-white p-6 shadow-soft">
        <h1 className="text-2xl font-black text-ink">Create your account</h1>
        <p className="mt-2 text-sm text-ink/65">
          Start saving translations and language preferences.
        </p>

        <form className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm font-semibold text-ink">Full name</span>
            <input
              type="text"
              placeholder="Your name"
              className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-ink">Email</span>
            <input
              type="email"
              placeholder="you@example.com"
              className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-ink">Password</span>
            <input
              type="password"
              placeholder="Create a password"
              className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
            />
          </label>
          <button
            type="button"
            className="focus-ring w-full rounded-md bg-coral px-4 py-3 text-sm font-bold text-white hover:bg-coral/90"
          >
            Register
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-ink/65">
          Already registered?{" "}
          <Link to="/login" className="font-bold text-leaf hover:text-leaf/80">
            Login
          </Link>
        </p>
      </div>
    </section>
  );
}
