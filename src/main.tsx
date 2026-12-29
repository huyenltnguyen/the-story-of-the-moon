import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import {
  ANIMATIONS_STORAGE_KEY,
  REDUCED_MOTION_ATTRIBUTE,
} from './hooks/useAnimationsPreference';
// Keep Lato on version 5. Version 6 packages a redesigned Lato with different
// letter widths, which rewraps the text.
import '@fontsource/lato/latin-400.css';
import '@fontsource/lato/latin-400-italic.css';
import '@fontsource/lato/latin-700.css';
// The isotope chart uses the Greek letter delta.
import '@fontsource/jetbrains-mono/greek-400.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import './styles/tokens.css';
import './styles/globals.css';

// Apply the saved "disable animations" preference before first paint to avoid a flash of motion.
if (window.localStorage.getItem(ANIMATIONS_STORAGE_KEY) === 'false') {
  document.documentElement.setAttribute(REDUCED_MOTION_ATTRIBUTE, '');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
