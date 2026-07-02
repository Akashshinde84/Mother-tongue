export default function Footer() {
  return (
    <footer className="border-t border-ink/10 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm text-ink/65 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>&copy; 2026 Mother Tongue Bridge. Built for inclusive communication.</p>
        <p className="font-medium text-ink/75">React + Vite + FastAPI + MongoDB Atlas</p>
      </div>
    </footer>
  );
}
