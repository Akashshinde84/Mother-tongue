import { useMemo, useState } from "react";

const ACCEPTED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export default function FileUpload() {
  const [files, setFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");

  const acceptedLabel = useMemo(() => {
    return ".pdf, .docx, .txt, .jpg, .png, .webp, .gif";
  }, []);

  function validateFile(file) {
    if (!ACCEPTED_TYPES.includes(file.type) && !file.name.match(/\.(pdf|docx|txt|jpg|jpeg|png|webp|gif)$/i)) {
      return "Unsupported file type.";
    }

    if (file.size > MAX_FILE_SIZE) {
      return "File exceeds 10MB limit.";
    }

    return "";
  }

  function handleSelectedFiles(rawFiles) {
    const nextFiles = [];
    let hasError = false;

    Array.from(rawFiles).forEach((file) => {
      const validationError = validateFile(file);
      if (validationError) {
        hasError = true;
        setMessage(`${file.name}: ${validationError}`);
        return;
      }

      nextFiles.push(file);
    });

    if (hasError && nextFiles.length === 0) {
      return;
    }

    setFiles((current) => [...current, ...nextFiles]);
    setMessage(nextFiles.length ? `${nextFiles.length} file(s) ready to upload.` : "");
  }

  async function uploadFiles() {
    if (!files.length) {
      setMessage("Please select at least one file.");
      return;
    }

    setUploading(true);
    setProgress(0);
    setMessage("Uploading...");

    try {
      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append("file", files[i]);

        setProgress(Math.round(((i) / files.length) * 100));
        setMessage(`Uploading ${files[i].name}...`);

        const response = await fetch(`${import.meta.env.VITE_API_URL || "/api/v1"}/uploads`, {
          method: "POST",
          body: formData,
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(data?.detail || `Upload failed for ${files[i].name}`);
        }
      }

      setProgress(100);
      setMessage(`Uploaded ${files.length} file(s) successfully.`);
      setFiles([]);
    } catch (error) {
      setMessage(error.message || "Upload failed.");
      setProgress(0);
    } finally {
      setUploading(false);
    }
  }

  function removeFile(index) {
    setFiles((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  return (
    <div className="space-y-5 rounded-2xl border border-ink/10 bg-white p-6 shadow-soft">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-coral">Document upload</p>
        <h2 className="mt-2 text-2xl font-black text-ink">Upload source files</h2>
        <p className="mt-2 text-sm text-ink/65">
          Drag and drop documents or images. We support {acceptedLabel} and send them to the FastAPI backend.
        </p>
      </div>

      <label
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
          isDragging ? "border-leaf bg-mist" : "border-ink/15 bg-ink/[0.02]"
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          handleSelectedFiles(event.dataTransfer.files);
        }}
      >
        <input
          type="file"
          multiple
          accept={acceptedLabel}
          className="hidden"
          onChange={(event) => handleSelectedFiles(event.target.files)}
        />
        <div className="rounded-full bg-leaf/10 p-3 text-leaf">
          <svg viewBox="0 0 24 24" className="h-8 w-8 fill-none stroke-current stroke-2">
            <path d="M12 16V4m0 0 4 4m-4-4-4 4" />
            <path d="M5 16v1a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-1" />
          </svg>
        </div>
        <p className="mt-4 text-lg font-semibold text-ink">Drop files here or click to browse</p>
        <p className="mt-1 text-sm text-ink/60">Maximum 10MB per file</p>
      </label>

      {message ? <p className="text-sm text-ink/75">{message}</p> : null}

      {uploading ? (
        <div className="space-y-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-ink/10">
            <div className="h-full rounded-full bg-leaf transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-sm text-ink/60">Uploading {files.length} file(s)...</p>
        </div>
      ) : null}

      {files.length > 0 ? (
        <div className="space-y-3">
          {files.map((file, index) => {
            const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
            const isImage = Boolean(previewUrl);

            return (
              <div key={`${file.name}-${index}`} className="flex items-start gap-3 rounded-xl border border-ink/10 bg-ink/[0.025] p-3">
                {isImage ? (
                  <img src={previewUrl} alt={file.name} className="h-16 w-16 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-coral/10 text-sm font-semibold text-coral">
                    {file.name.split(".").pop()?.toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{file.name}</p>
                  <p className="text-sm text-ink/60">{formatBytes(file.size)}</p>
                </div>

                <button type="button" onClick={() => removeFile(index)} className="text-sm font-semibold text-coral">
                  Remove
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={uploadFiles}
            disabled={uploading}
            className="w-full rounded-md bg-leaf px-4 py-3 text-sm font-bold text-white transition hover:bg-leaf/90 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {uploading ? "Uploading..." : "Send files to backend"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
