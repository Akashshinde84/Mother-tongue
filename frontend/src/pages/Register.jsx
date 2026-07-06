import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser, saveAuthSession } from "../services/api";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    native_language: "English",
    learning_language: "Spanish",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.full_name.trim() || !form.email.trim() || !form.password.trim()) {
      setError("Please fill in your name, email, and password.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const authData = await registerUser({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
        native_language: form.native_language,
        learning_language: form.learning_language,
      });
      saveAuthSession(authData);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Unable to create your account right now.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto grid min-h-[calc(100vh-145px)] max-w-md place-items-center px-4 py-12">
      <div className="w-full rounded-lg border border-ink/10 bg-white p-6 shadow-soft">
        <h1 className="text-2xl font-black text-ink">Create your account</h1>
        <p className="mt-2 text-sm text-ink/65">
          Start saving translations and language preferences.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <label className="block">
            <span className="text-sm font-semibold text-ink">Full name</span>
            <input
              name="full_name"
              type="text"
              value={form.full_name}
              onChange={handleChange}
              placeholder="Your name"
              className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
              autoComplete="name"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-ink">Email</span>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
              className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
              autoComplete="email"
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-ink">Password</span>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Create a password"
              className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
              autoComplete="new-password"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-ink">Native language</span>
              <input
                name="native_language"
                type="text"
                value={form.native_language}
                onChange={handleChange}
                className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Learning language</span>
              <input
                name="learning_language"
                type="text"
                value={form.learning_language}
                onChange={handleChange}
                className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
              />
            </label>
          </div>

          {error ? <p className="text-sm font-medium text-coral">{error}</p> : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="focus-ring flex w-full items-center justify-center rounded-md bg-coral px-4 py-3 text-sm font-bold text-white transition hover:bg-coral/90 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Creating account...
              </span>
            ) : (
              "Register"
            )}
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
