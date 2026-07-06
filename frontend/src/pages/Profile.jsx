import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { clearAuthSession, getStoredAuthSession } from "../services/api";
import { changePassword, getProfile, updateProfile } from "../services/profile";

export default function Profile() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", native_language: "", learning_language: "" });
  const [passwordForm, setPasswordForm] = useState({ current_password: "", new_password: "" });
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(getStoredAuthSession().user);

  useEffect(() => {
    async function loadProfile() {
      setIsLoading(true);
      try {
        const profile = await getProfile();
        setUser(profile);
        setForm({
          full_name: profile.full_name || "",
          native_language: profile.native_language || "",
          learning_language: profile.learning_language || "",
        });
      } catch (error) {
        setMessage(error.message || "Unable to load profile.");
      } finally {
        setIsLoading(false);
      }
    }

    loadProfile();
  }, []);

  function handleProfileChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");

    try {
      const updatedUser = await updateProfile(form);
      setUser(updatedUser);
      setMessage("Profile updated successfully.");
    } catch (error) {
      setMessage(error.message || "Unable to update profile.");
    } finally {
      setIsSaving(false);
    }
  }

  function handlePasswordChange(event) {
    const { name, value } = event.target;
    setPasswordForm((current) => ({ ...current, [name]: value }));
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setIsChangingPassword(true);
    setMessage("");

    try {
      const response = await changePassword(passwordForm);
      setPasswordForm({ current_password: "", new_password: "" });
      setMessage(response.message || "Password updated.");
    } catch (error) {
      setMessage(error.message || "Unable to change password.");
    } finally {
      setIsChangingPassword(false);
    }
  }

  function handleLogout() {
    clearAuthSession();
    navigate("/login");
  }

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Profile</p>
        <h1 className="mt-2 text-3xl font-black text-ink">Manage your account</h1>
        <p className="mt-2 max-w-2xl text-ink/65">Update your details, change your password, and manage your session.</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-2xl border border-ink/10 bg-white p-6 shadow-soft">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-leaf/10 text-2xl font-black text-leaf">
              {user?.full_name?.charAt(0) || "U"}
            </div>
            <div>
              <h2 className="text-xl font-black text-ink">{user?.full_name || "Your profile"}</h2>
              <p className="text-sm text-ink/65">{user?.email || "student@example.com"}</p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-ink/10 bg-mist p-4">
            <p className="text-sm font-semibold text-ink/60">Languages</p>
            <p className="mt-2 text-lg font-bold text-ink">{user?.native_language || "English"} → {user?.learning_language || "Marathi"}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-6 w-full rounded-lg border border-coral/20 bg-coral/10 px-4 py-3 text-sm font-bold text-coral transition hover:bg-coral/20"
          >
            Logout
          </button>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-ink/10 bg-white p-6 shadow-soft">
            <h2 className="text-xl font-bold text-ink">Update profile</h2>
            {isLoading ? (
              <div className="mt-4 text-sm text-ink/65">Loading profile...</div>
            ) : (
              <form className="mt-4 space-y-4" onSubmit={handleProfileSubmit}>
                <label className="block">
                  <span className="text-sm font-semibold text-ink">Name</span>
                  <input
                    name="full_name"
                    value={form.full_name}
                    onChange={handleProfileChange}
                    className="focus-ring mt-2 w-full rounded-lg border border-ink/15 px-4 py-3"
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-semibold text-ink">Native language</span>
                    <input
                      name="native_language"
                      value={form.native_language}
                      onChange={handleProfileChange}
                      className="focus-ring mt-2 w-full rounded-lg border border-ink/15 px-4 py-3"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-semibold text-ink">Learning language</span>
                    <input
                      name="learning_language"
                      value={form.learning_language}
                      onChange={handleProfileChange}
                      className="focus-ring mt-2 w-full rounded-lg border border-ink/15 px-4 py-3"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center justify-center rounded-lg bg-leaf px-4 py-3 text-sm font-bold text-white transition hover:bg-leaf/90 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSaving ? "Saving..." : "Save changes"}
                </button>
              </form>
            )}
          </div>

          <div className="rounded-2xl border border-ink/10 bg-white p-6 shadow-soft">
            <h2 className="text-xl font-bold text-ink">Change password</h2>
            <form className="mt-4 space-y-4" onSubmit={handlePasswordSubmit}>
              <label className="block">
                <span className="text-sm font-semibold text-ink">Current password</span>
                <input
                  type="password"
                  name="current_password"
                  value={passwordForm.current_password}
                  onChange={handlePasswordChange}
                  className="focus-ring mt-2 w-full rounded-lg border border-ink/15 px-4 py-3"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-ink">New password</span>
                <input
                  type="password"
                  name="new_password"
                  value={passwordForm.new_password}
                  onChange={handlePasswordChange}
                  className="focus-ring mt-2 w-full rounded-lg border border-ink/15 px-4 py-3"
                />
              </label>
              <button
                type="submit"
                disabled={isChangingPassword}
                className="flex items-center justify-center rounded-lg bg-coral px-4 py-3 text-sm font-bold text-white transition hover:bg-coral/90 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isChangingPassword ? "Updating..." : "Change password"}
              </button>
            </form>
          </div>

          {message ? <p className="text-sm font-medium text-ink/70">{message}</p> : null}
        </div>
      </div>
    </section>
  );
}
