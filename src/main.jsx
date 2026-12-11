import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { AppProvider } from './app/AppContext.jsx';
import './styles/tokens.css';
import './styles/base.css';
import './styles/login.css';
import './styles/booth-v2.css';
import './styles/studio.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </React.StrictMode>,
);
