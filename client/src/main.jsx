import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles.css';
import App from './App.jsx';
import { UiProvider } from './theme.jsx';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <UiProvider>
      <App />
    </UiProvider>
  </BrowserRouter>
);
