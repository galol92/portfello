import{createRoot}from'react-dom/client';import App from'./App';import{Lock}from'./More';import'./style.css';
createRoot(document.getElementById('root')).render(<Lock><App/></Lock>);
if('serviceWorker'in navigator&&import.meta.env.PROD)navigator.serviceWorker.register('./sw.js');
