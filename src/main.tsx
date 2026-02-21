import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AppStateProvider } from './state/AppStateContext';
import { GoogleAuthProvider } from './state/GoogleAuthContext';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <GoogleAuthProvider>
      <AppStateProvider>
        <App />
      </AppStateProvider>
    </GoogleAuthProvider>
  </React.StrictMode>
);
