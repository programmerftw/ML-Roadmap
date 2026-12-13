import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './inference.css';
import './resources.css';

const root = document.getElementById('root')!;
const app = <StrictMode><App /></StrictMode>;
// Filtered library URLs must be rendered with their own query, not the default list.
if (root.dataset.route === location.pathname && !location.search) hydrateRoot(root, app);
else createRoot(root).render(app);
