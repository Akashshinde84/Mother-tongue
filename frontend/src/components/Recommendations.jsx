import { Link } from 'react-router-dom';
import useResource from '../hooks/useResource.js';
import { Alert, Loading } from './UI.jsx';
export default function Recommendations() {
  const resource = useResource('/api/ai/recommendations');
  return <section className="panel recommendations"><h2>Your next useful step</h2><Alert onRetry={resource.retry}>{resource.error}</Alert>{resource.loading ? <Loading label="Finding useful lessons…"/> : resource.data && <><p className="small muted">Based on your {resource.data.target_language} lessons and saved quiz percentages.</p>{resource.data.recommendations.length ? <ul>{resource.data.recommendations.map(item => <li key={item.lesson_id}><Link to={`/lessons/${item.lesson_id}`}>{item.title}</Link><p className="small muted">{item.reason}</p></li>)}</ul> : <p className="muted">No next lesson is suggested right now. Revisit your completed lessons or explore the library.</p>}</>}</section>;
}
