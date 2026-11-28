import { NavLink } from "react-router-dom";
export default function AIToolNav() {
  return (
    <nav className="ai-tool-nav" aria-label="Writing tools">
      <NavLink to="/translate">Translate</NavLink>
      <NavLink to="/grammar">Grammar coach</NavLink>
    </nav>
  );
}
