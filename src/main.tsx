import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {preloadAllUiAssets} from './core/responsivePanel.ts';
import './index.css';

preloadAllUiAssets();

createRoot(document.getElementById('root')!).render(<App />);
