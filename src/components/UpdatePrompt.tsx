import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from './Button';

/** Shows when a new version is ready; the user chooses when to reload (no lost input mid-gate). */
export function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], offlineReady: [offlineReady, setOfflineReady], updateServiceWorker } = useRegisterSW();
  if (!needRefresh && !offlineReady) return null;
  return (
    <div className="win" role="alert" style={{ position: 'fixed', left: 16, right: 16, bottom: 'calc(84px + env(safe-area-inset-bottom, 0px))', zIndex: 80, maxWidth: 528, margin: '0 auto', padding: '12px 14px' }}>
      <div className="sys"><p><span>[SYSTEM]</span>{needRefresh ? 'A new version of the System is ready.' : 'Ready to work offline.'}</p></div>
      <div className="row" style={{ marginTop: 8 }}>
        {needRefresh && <Button variant="primary" small style={{ flex: 1 }} onClick={() => void updateServiceWorker(true)}>Update now</Button>}
        <Button small style={{ flex: 1 }} onClick={() => { setNeedRefresh(false); setOfflineReady(false); }}>{needRefresh ? 'Later' : 'OK'}</Button>
      </div>
    </div>
  );
}
