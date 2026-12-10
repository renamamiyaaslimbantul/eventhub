import './style.css';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const app = document.querySelector('#app');
app.innerHTML = `
  <main class="starter">
    <span class="badge">Milestone 01 — Vite Setup Ready</span>
    <h1>EventHub</h1>
    <p>Portal pendaftaran event &amp; seminar kampus siap dikembangkan pada Milestone 03.</p>
    <code>API Base URL: ${apiBaseUrl}</code>
  </main>
`;
