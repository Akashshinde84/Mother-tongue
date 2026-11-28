import useResource from "../hooks/useResource.js";
import { Alert } from "./UI.jsx";
export default function AIUsageNotice() {
  const resource = useResource("/api/ai/capabilities");
  return (
    <div className="ai-usage-notice">
      <Alert onRetry={resource.retry}>{resource.error}</Alert>
      {resource.data && (
        <p className="small muted">
          {resource.data.message} Up to {resource.data.requests_per_minute}{" "}
          requests per minute and {resource.data.requests_per_day} per UTC day
          across AI tools. Failed provider requests also count. AI can make
          mistakes; avoid sharing sensitive information.
        </p>
      )}
    </div>
  );
}
