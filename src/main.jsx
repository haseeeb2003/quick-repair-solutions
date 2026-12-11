import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { RealtimeProvider } from './context/RealtimeContext';
import App from './App';
import './styles/global.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProvider>
        <RealtimeProvider>
          <App />
        </RealtimeProvider>
      </AppProvider>
    </BrowserRouter>
  </React.StrictMode>
);
