import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './auth';
import { ToastProvider } from './ui/toast';
import './index.css';

// Trang demo camera chạy độc lập: không đăng nhập, không gọi máy chủ, không đụng tới CSDL.
const CameraDemo = lazy(() => import('./camera/CameraDemo'));
const demo = /^\/demo-camera\/?$/.test(window.location.pathname);

ReactDOM.createRoot(document.getElementById('root')!).render(
  demo ? <Suspense fallback={null}><CameraDemo /></Suspense> : <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
