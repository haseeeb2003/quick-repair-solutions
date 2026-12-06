import React from 'react';
import ReactDOM from 'react-dom/client'; // Use `react-dom/client` for React 18
import { BrowserRouter as Router } from 'react-router-dom';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

// Create the root element for React 18
const root = ReactDOM.createRoot(document.getElementById('root'));

// Render the application
root.render(
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>
);

// Optional: Log web vitals (if required)
reportWebVitals();
