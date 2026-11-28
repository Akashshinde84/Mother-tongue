import { useState } from "react";
export default function CopyButton({ text, label = "Copy text" }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied to clipboard.");
    } catch {
      setStatus("Copy unavailable. Select and copy the text manually.");
    }
  }
  return (
    <div>
      <button className="button button-outline" type="button" onClick={copy}>
        {label}
      </button>
      <span className="small" role="status">
        {status}
      </span>
    </div>
  );
}
