import { Link } from "react-router-dom";
import { Brand } from "../components/UI.jsx";
import Illustration from "../components/Illustration.jsx";
import Icon from "../components/Icon.jsx";
import { hasSession } from "../api/session.js";
export default function Landing() {
  const authed = hasSession();
  return (
    <div className="landing">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="public-header">
        <Brand />
        <nav aria-label="Website navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#learning-tools">Your learning toolkit</a>
          <Link to="/login" className="login-link">
            Log in
          </Link>
          <Link
            className="button button-small"
            to={authed ? "/dashboard" : "/register"}
          >
            {authed ? "My dashboard" : "Start learning"}
            <Icon name="arrow" size={17} />
          </Link>
        </nav>
      </header>
      <main id="main-content" tabIndex="-1">
        <section className="landing-hero">
          <div className="hero-copy">
            <span className="overline">
              <span className="status-dot" />
              YOUR WORDS. A WORLD OF POSSIBILITIES.
            </span>
            <h1 tabIndex="-1">
              A new language.
              <br />A little closer
              <br />
              to <em>your world.</em>
            </h1>
            <p>
              Learn at your pace, find confidence in conversation, and make
              every new word a meaningful connection.
            </p>
            <div className="hero-actions">
              <Link to={authed ? "/dashboard" : "/register"} className="button">
                Begin your journey
                <Icon name="arrow" size={18} />
              </Link>
              <a href="#how-it-works" className="button button-outline">
                Explore how it works
              </a>
            </div>
            <div className="hero-note">
              <Icon name="check" size={16} />
              Guided lessons <span>·</span> AI conversation practice{" "}
              <span>·</span> Real progress
            </div>
          </div>
          <div className="hero-art">
            <div className="art-label">
              <Icon name="globe" size={17} />
              Curiosity has no borders.
            </div>
            <Illustration />
            <div className="art-bottom">
              <span className="tiny-label">ONE WORD AT A TIME</span>
              <span className="scribble">Hello, new possibilities.</span>
            </div>
          </div>
        </section>
        <section className="value-strip" aria-label="Ways to learn">
          <span>
            <Icon name="book" />
            Learn with purpose
          </span>
          <span>
            <Icon name="chat" />
            Practice with confidence
          </span>
          <span>
            <Icon name="chart" />
            See how far you’ve come
          </span>
        </section>
        <section id="how-it-works" className="landing-section">
          <div className="section-intro">
            <span className="eyebrow">LESS PRESSURE. MORE POSSIBILITY.</span>
            <h2>
              A learning rhythm
              <br />
              that feels like you.
            </h2>
            <p>
              Build your understanding, put it into practice, and celebrate the
              progress you make along the way.
            </p>
          </div>
          <div className="steps-grid">
            {[
              [
                "01",
                "book",
                "Make a little discovery",
                "Explore lessons and vocabulary in your chosen language. Take time with the words that matter to you.",
              ],
              [
                "02",
                "chat",
                "Let the conversation begin",
                "Try a sentence with your AI tutor. Ask a question, practice an introduction, or simply say hello.",
              ],
              [
                "03",
                "trophy",
                "Turn practice into progress",
                "Check your understanding with a quiz and see your lesson completions and scores in your dashboard.",
              ],
            ].map(([number, icon, title, copy]) => (
              <article key={number}>
                <div className="step-top">
                  <span>{number}</span>
                  <Icon name={icon} size={27} />
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>
        <section
          id="learning-tools"
          className="landing-section toolkit-section"
        >
          <div className="toolkit-visual">
            <div className="word-card">
              <span className="eyebrow">A SMALL WORD. A BIG CONNECTION.</span>
              <strong>Hola.</strong>
              <span>Spanish for “Hello.”</span>
              <div>
                <Icon name="spark" size={18} />
                Every conversation starts somewhere.
              </div>
            </div>
            <div className="word-orbit" aria-hidden="true">
              अ <span>あ</span> A
            </div>
          </div>
          <div>
            <span className="eyebrow">YOUR PERSONAL LEARNING TOOLKIT</span>
            <h2>
              From “I’ll try”
              <br />
              to “I can.”
            </h2>
            <p>
              A focused space for the things that help you learn: clear lessons,
              thoughtful practice, and a view of your own progress.
            </p>
            <ul className="check-list">
              <li>
                <Icon name="check" />
                Vocabulary you can come back to
              </li>
              <li>
                <Icon name="check" />
                An AI tutor for conversation practice
              </li>
              <li>
                <Icon name="check" />
                Quizzes that check your understanding
              </li>
            </ul>
            <Link to="/register" className="text-link">
              Make room for a new language
              <Icon name="arrow" size={18} />
            </Link>
          </div>
        </section>
        <section className="landing-cta">
          <span className="eyebrow">THE FIRST WORD IS YOURS</span>
          <h2>
            Your next chapter
            <br />
            could start with hello.
          </h2>
          <Link
            className="button button-lime"
            to={authed ? "/dashboard" : "/register"}
          >
            Let’s get started
            <Icon name="arrow" size={18} />
          </Link>
          <span className="cta-decoration" aria-hidden="true">
            aあ
          </span>
        </section>
      </main>
      <footer className="public-footer">
        <Brand />
        <span>A little learning. A world of connection.</span>
        <Link to="/login">
          Your learning space
          <Icon name="arrow" size={16} />
        </Link>
      </footer>
    </div>
  );
}
