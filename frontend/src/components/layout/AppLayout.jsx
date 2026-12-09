/** File: src/components/layout/AppLayout.jsx — Shared background, header, content outlet and footer. */
import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import Navbar from './Navbar';
import Footer from './Footer';
import ProductExperience from './ProductExperience';
import FloatingAssistant from './FloatingAssistant';
import { apiRequest } from '../../services/api';
export default function AppLayout() {
  const { pathname } = useLocation();
  const [settings, setSettings] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/experience', { signal: controller.signal, anonymous: true, timeoutMs: 4000 })
      .then(setSettings).catch(() => { if (!controller.signal.aborted) setSettings({}); });
    return () => controller.abort();
  }, []);

  // BrowserRouter does not support React Router's data-router ScrollRestoration.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  if (pathname === '/admin' || pathname === '/admin/demo') {
    return <Outlet context={{ settings: settings || {}, setSettings }} />;
  }
  return <ProductExperience settings={settings || { welcome: false, announcement: false }}
    renderFooter={(startTour, demo) => <Footer startTour={startTour} demo={demo} />}>
    {(startTour, paused, demo) => <>
      <div className="sculpture" aria-hidden="true" />
      <Navbar startTour={startTour} demo={demo} />
      <main className="site-main"><Outlet context={{ settings: settings || {}, setSettings, startTour, demo }} /></main>
      {settings?.assistant !== false && <FloatingAssistant paused={paused} />}
    </>}
  </ProductExperience>;
}
