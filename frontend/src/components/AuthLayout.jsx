import { Link } from "react-router-dom";
import Illustration from "./Illustration.jsx";
import { Brand } from "./UI.jsx";
import Icon from "./Icon.jsx";
export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <a className="skip-link" href="#main-content">
        Skip to form
      </a>
      <aside className="auth-story">
        <Brand />
        <div className="auth-story-copy">
          <span className="eyebrow">A LANGUAGE IS A NEW BEGINNING</span>
          <h2>
            Find your words.
            <br />
            Find your world.
          </h2>
          <p>
            Build confidence one lesson, one conversation, and one little
            breakthrough at a time.
          </p>
        </div>
        <Illustration />
        <div className="auth-story-footer">
          <Icon name="leaf" size={18} />
          Room to learn. Space to grow.
        </div>
      </aside>
      <div className="auth-content">
        <Link to="/" className="back-link">
          <Icon name="back" size={17} />
          Back to home
        </Link>
        <main id="main-content" className="auth-form-panel" tabIndex="-1">
          {children}
        </main>
        <p className="auth-footnote">
          <Icon name="shield" size={15} />A personal space for your learning
          journey.
        </p>
      </div>
    </div>
  );
}
