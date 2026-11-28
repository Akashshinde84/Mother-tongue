import { Component } from 'react';
export default class ErrorBoundary extends Component {
  state = {failed: false};
  static getDerivedStateFromError() {return {failed: true};}
  render() {
    if (this.state.failed) return <main className="not-found"><h1 tabIndex="-1">Let’s try that again.</h1><p role="alert">The page could not be displayed. Reload to try again.</p><button type="button" className="button" onClick={()=>window.location.reload()}>Reload application</button></main>;
    return this.props.children;
  }
}
