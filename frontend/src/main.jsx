import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error('PeopleFlow could not render', error);
    this.setState({ error });
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="login-shell">
          <section className="login-card">
            <h1>PeopleFlow could not load</h1>
            <p>Refresh the page. If the problem continues, clear this site's stored data and sign in again.</p>
            {this.state.error && <div className="alert error">Details: {this.state.error.message}</div>}
            <button className="primary" onClick={() => window.location.reload()}>Refresh</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);

