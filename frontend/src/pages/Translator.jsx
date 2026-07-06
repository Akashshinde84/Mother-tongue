import { useState } from "react";
import FileUpload from "../components/FileUpload";

export default function Translator() {
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [sourceLanguage, setSourceLanguage] = useState("English");
  const [targetLanguage, setTargetLanguage] = useState("Marathi");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleTranslate() {
    if (!sourceText.trim()) {
      setMessage("Please enter text to translate.");
      return;
    }

    setLoading(true);
    setMessage("Translating...");

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || "/api/v1"}/translate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sourceText }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.detail || "Translation failed.");
      }

      setTranslatedText(data?.translated_text || "");
      setMessage("Translation complete.");
    } catch (error) {
      setTranslatedText("");
      setMessage(error.message || "Translation failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!translatedText) {
      setMessage("There is no translated text to copy.");
      return;
    }

    await navigator.clipboard.writeText(translatedText);
    setMessage("Translated text copied to clipboard.");
  }

  function handleDownload() {
    if (!translatedText) {
      setMessage("There is no translated text to download.");
      return;
    }

    const blob = new Blob([translatedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `translation-${targetLanguage.toLowerCase()}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage("Translation downloaded.");
  }

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Translator</p>
        <h1 className="mt-2 text-3xl font-black text-ink">Translate educational text</h1>
        <p className="mt-2 max-w-2xl text-ink/65">
          Enter English text, choose a target language, and use the result actions to copy or download the translation.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-lg border border-ink/10 bg-white p-6 shadow-soft">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="text-sm font-bold text-ink">Source language</span>
              <select
                value={sourceLanguage}
                onChange={(event) => setSourceLanguage(event.target.value)}
                className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
              >
                <option>English</option>
                <option>Hindi</option>
                <option>Marathi</option>
                <option>Tamil</option>
              </select>
            </label>

            <label className="block">
              <span className="text-sm font-bold text-ink">Target language</span>
              <select
                value={targetLanguage}
                onChange={(event) => setTargetLanguage(event.target.value)}
                className="focus-ring mt-2 w-full rounded-md border border-ink/15 px-4 py-3"
              >
                <option>Marathi</option>
                <option>Hindi</option>
                <option>English</option>
                <option>Tamil</option>
              </select>
            </label>
          </div>

          <label className="mt-4 block">
            <span className="text-sm font-bold text-ink">Text to translate</span>
            <textarea
              rows="10"
              value={sourceText}
              onChange={(event) => setSourceText(event.target.value)}
              placeholder="Type an educational paragraph in English..."
              className="focus-ring mt-2 w-full resize-none rounded-md border border-ink/15 px-4 py-3"
            />
          </label>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleTranslate}
              disabled={loading}
              className="rounded-md bg-leaf px-4 py-3 text-sm font-bold text-white transition hover:bg-leaf/90 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? "Translating..." : "Translate"}
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-md border border-ink/15 bg-white px-4 py-3 text-sm font-bold text-ink transition hover:bg-ink/[0.03]"
            >
              Copy
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="rounded-md border border-ink/15 bg-white px-4 py-3 text-sm font-bold text-ink transition hover:bg-ink/[0.03]"
            >
              Download
            </button>
          </div>

          {message ? <p className="mt-4 text-sm text-ink/70">{message}</p> : null}
        </div>

        <div className="space-y-6">
          <FileUpload />

          <div className="rounded-lg border border-ink/10 bg-white p-6 shadow-soft">
            <p className="text-sm font-bold text-ink">Translation output</p>
            <div className="mt-3 min-h-48 rounded-md border border-dashed border-leaf/35 bg-mist p-4">
              {translatedText ? (
                <p className="whitespace-pre-wrap text-ink/80">{translatedText}</p>
              ) : (
                <p className="text-ink/65">
                  Your translated text will appear here after the API responds.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
