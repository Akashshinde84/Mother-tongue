import { useEffect, useMemo, useRef, useState } from "react";
import { simplifyText, translateText, generateSpeech } from "../services/api";
import { createHistoryItem } from "../services/history";

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "in",
  "into",
  "is",
  "it",
  "of",
  "on",
  "or",
  "our",
  "that",
  "the",
  "their",
  "this",
  "to",
  "use",
  "using",
  "with",
]);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightText(text, keywords) {
  if (!text) return null;

  const safeKeywords = keywords.filter(Boolean);
  if (!safeKeywords.length) return <span>{text}</span>;

  const pattern = new RegExp(`(${safeKeywords.map(escapeRegExp).join("|")})`, "gi");

  const parts = text.split(pattern);

  return (
    <>
      {parts.map((part, index) => {
        const isKeyword = safeKeywords.some((keyword) => keyword.toLowerCase() === part.toLowerCase());
        return isKeyword ? (
          <span key={`${part}-${index}`} className="rounded bg-leaf/10 px-1 py-0.5 font-semibold text-leaf">
            {part}
          </span>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        );
      })}
    </>
  );
}

export default function Explanation() {
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [simplifiedText, setSimplifiedText] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [audioLoading, setAudioLoading] = useState(false);
  const audioRef = useRef(null);

  const keywords = useMemo(() => {
    const words = sourceText
      .toLowerCase()
      .match(/[a-zA-Z]{3,}/g)
      ?.filter((word) => !STOP_WORDS.has(word.toLowerCase()))
      .slice(0, 6);

    return Array.from(new Set(words || []));
  }, [sourceText]);

  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  async function handleExplain() {
    if (!sourceText.trim()) {
      setMessage("Please enter text to explain.");
      return;
    }

    setLoading(true);
    setMessage("Preparing an easy Marathi explanation...");

    try {
      const [translationData, simplifyData] = await Promise.all([
        translateText(sourceText),
        simplifyText(sourceText),
      ]);

      setTranslatedText(translationData?.translated_text || "");
      setSimplifiedText(simplifyData?.simplified_text || "");
      await createHistoryItem({
        item_type: "explanation",
        title: "Explanation generated",
        summary: `Translated and simplified ${sourceText.slice(0, 80)}${sourceText.length > 80 ? "..." : ""}`,
        content: simplifyData?.simplified_text || "",
        metadata: { translated_text: translationData?.translated_text || "" },
      });
      setMessage("Explanation ready.");
    } catch (error) {
      setTranslatedText("");
      setSimplifiedText("");
      setMessage(error.message || "Unable to explain the text right now.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateAudio() {
    if (!translatedText.trim() && !simplifiedText.trim()) {
      setMessage("Generate an explanation before creating audio.");
      return;
    }

    const textToSpeak = simplifiedText.trim() || translatedText.trim();
    if (!textToSpeak) {
      setMessage("No text available for audio.");
      return;
    }

    setAudioLoading(true);
    setMessage("Generating audio...");

    try {
      const data = await generateSpeech(textToSpeak, "mr-IN");

      const nextAudioUrl = `${import.meta.env.VITE_API_URL || "/api/v1"}${data?.audio_url || ""}`;
      setAudioUrl(nextAudioUrl);
      setMessage("Audio ready. Click play to hear it.");
    } catch (error) {
      setAudioUrl("");
      setMessage(error.message || "Unable to generate audio.");
    } finally {
      setAudioLoading(false);
    }
  }

  function handlePlay() {
    audioRef.current?.play();
  }

  function handlePause() {
    audioRef.current?.pause();
  }

  function handleStop() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }

  function handleReplay() {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
    }
  }

  function handleDownload() {
    if (!audioUrl) {
      setMessage("Generate audio first to download it.");
      return;
    }

    const link = document.createElement("a");
    link.href = audioUrl;
    link.download = "explanation-audio.mp3";
    link.click();
  }

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Explanation</p>
        <h1 className="mt-2 text-3xl font-black text-ink">Easy Marathi explanations for school learning</h1>
        <p className="mt-2 max-w-2xl text-ink/65">
          Paste educational content and get a translated version plus a simple explanation with key ideas highlighted.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-ink/10 bg-white p-6 shadow-soft">
          <label className="block">
            <span className="text-sm font-bold text-ink">Educational text</span>
            <textarea
              rows="10"
              value={sourceText}
              onChange={(event) => setSourceText(event.target.value)}
              placeholder="Type a lesson, paragraph, or topic you want explained..."
              className="focus-ring mt-2 w-full resize-none rounded-xl border border-ink/15 px-4 py-3"
            />
          </label>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExplain}
              disabled={loading}
              className="rounded-lg bg-leaf px-4 py-3 text-sm font-bold text-white transition hover:bg-leaf/90 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? "Generating..." : "Generate explanation"}
            </button>
            <button
              type="button"
              onClick={() => {
                setSourceText("");
                setTranslatedText("");
                setSimplifiedText("");
                setMessage("");
              }}
              className="rounded-lg border border-ink/15 bg-white px-4 py-3 text-sm font-bold text-ink transition hover:bg-ink/[0.03]"
            >
              Clear
            </button>
          </div>

          {message ? <p className="mt-4 text-sm text-ink/70">{message}</p> : null}

          {keywords.length > 0 ? (
            <div className="mt-5 rounded-xl border border-ink/10 bg-mist p-4">
              <p className="text-sm font-bold text-ink">Highlighted keywords</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {keywords.map((keyword) => (
                  <span key={keyword} className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-leaf shadow-sm">
                    {keyword}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-ink/10 bg-white p-6 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Translated text</h2>
              <span className="rounded-full bg-coral/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-coral">
                Marathi
              </span>
            </div>
            <div className="mt-4 min-h-40 rounded-xl border border-dashed border-coral/30 bg-mist p-4">
              {translatedText ? (
                <p className="whitespace-pre-wrap text-ink/80">{highlightText(translatedText, keywords)}</p>
              ) : (
                <p className="text-ink/65">Your translated explanation will appear here after processing.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-ink/10 bg-white p-6 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Simplified explanation</h2>
              <span className="rounded-full bg-leaf/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-leaf">
                Easy language
              </span>
            </div>
            <div className="mt-4 min-h-40 rounded-xl border border-dashed border-leaf/30 bg-mist p-4">
              {simplifiedText ? (
                <p className="whitespace-pre-wrap text-ink/80">{highlightText(simplifiedText, keywords)}</p>
              ) : (
                <p className="text-ink/65">The simpler school-friendly explanation will appear here.</p>
              )}
            </div>

            <div className="mt-5 rounded-xl border border-ink/10 bg-mist p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-ink">Audio player</p>
                  <p className="text-sm text-ink/65">Play the explanation aloud with the built-in audio controls.</p>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateAudio}
                  disabled={audioLoading}
                  className="rounded-lg bg-coral px-4 py-2 text-sm font-bold text-white transition hover:bg-coral/90 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {audioLoading ? "Creating..." : "Generate audio"}
                </button>
              </div>

              {audioUrl ? (
                <>
                  <audio ref={audioRef} src={audioUrl} className="mt-4 w-full" preload="metadata" />
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={handlePlay} className="rounded-lg bg-leaf px-3 py-2 text-sm font-semibold text-white transition hover:bg-leaf/90">
                      Play
                    </button>
                    <button type="button" onClick={handlePause} className="rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-semibold text-ink transition hover:bg-ink/[0.03]">
                      Pause
                    </button>
                    <button type="button" onClick={handleStop} className="rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-semibold text-ink transition hover:bg-ink/[0.03]">
                      Stop
                    </button>
                    <button type="button" onClick={handleReplay} className="rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-semibold text-ink transition hover:bg-ink/[0.03]">
                      Replay
                    </button>
                    <button type="button" onClick={handleDownload} className="rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-semibold text-ink transition hover:bg-ink/[0.03]">
                      Download Audio
                    </button>
                  </div>
                </>
              ) : (
                <p className="mt-4 text-sm text-ink/65">Generate audio to unlock the player controls.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
