import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser, saveAuthSession } from "../services/api";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.email.trim() || !form.password.trim()) {
      setError("Please provide both email and password.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const authData = await loginUser({
        email: form.email.trim(),
        password: form.password,
      });
      saveAuthSession(authData);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Unable to log in right now.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto grid min-h-[calc(100vh-145px)] max-w-md place-items-center px-4 py-12">
      <div className="w-full rounded-lg border border-ink/10 bg-white p-6 shadow-soft">
        <h1 className="text-2xl font-black text-ink">Welcome back</h1>
        <p className="mt-2 text-sm text-ink/65">Sign in to continue building your phrase bridge.</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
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
              placeholder="Enter your password"
              className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
              autoComplete="current-password"
            />
          </label>

          {error ? <p className="text-sm font-medium text-coral">{error}</p> : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="focus-ring flex w-full items-center justify-center rounded-md bg-leaf px-4 py-3 text-sm font-bold text-white transition hover:bg-leaf/90 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Logging in...
              </span>
            ) : (
              "Login"
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-ink/65">
          New here?{" "}
          <Link to="/register" className="font-bold text-leaf hover:text-leaf/80">
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}
