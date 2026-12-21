import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App.jsx';

import Console from './extension/Console.jsx';

const root = createRoot(document.getElementById('root'));
const open = () => root.render(<App />);
if (import.meta.env.VITE_DEMO_AT) open();
else root.render(<Console open={open} />);
