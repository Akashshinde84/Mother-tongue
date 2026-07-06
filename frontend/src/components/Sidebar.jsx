import { NavLink } from "react-router-dom";

const links = [
  { label: "Overview", to: "/dashboard" },
  { label: "Translator", to: "/translator" },
  { label: "Explanation", to: "/explanation" },
  { label: "Chat", to: "/chat" },
  { label: "Profile", to: "/profile" },
];

function sidebarClass({ isActive }) {
  return [
    "block rounded-md px-4 py-3 text-sm font-semibold transition",
    isActive ? "bg-leaf text-white" : "text-ink/70 hover:bg-white hover:text-ink",
  ].join(" ");
}

export default function Sidebar() {
  return (
    <aside className="h-fit rounded-lg border border-ink/10 bg-white p-3 shadow-soft">
      <div className="px-3 py-2">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-coral">Workspace</p>
        <h2 className="mt-1 text-lg font-bold">Language Tools</h2>
      </div>
      <nav className="mt-3 space-y-1">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} className={sidebarClass}>
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
