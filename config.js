// API Configuration
// Update this URL when deploying to production
const API_BASE_URL = window.location.hostname === 'localhost'
  ? 'http://localhost:5000/api'
  : 'https://your-render-app-url.onrender.com/api';

export { API_BASE_URL };