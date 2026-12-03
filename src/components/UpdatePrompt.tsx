import { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useHunter } from '@/store/useHunter';
import { markUpdating, takeJustUpdated, watchForUpdates } from '@/lib/appUpdate';
import { UpdateBanner } from './UpdateBanner';

const OFFLINE_NOTE_MS = 4000;

/** Shows a top banner when a new version is ready; the user chooses when to reload (no lost input mid-gate). */
export function UpdatePrompt() {
  const stop = useRef<() => void>(() => {});
  const [updating, setUpdating] = useState(false);
  const { needRefresh: [needRefresh, setNeedRefresh], offlineReady: [offlineReady, setOfflineReady], updateServiceWorker } = useRegisterSW({
    onRegisteredSW: (_url, reg) => { stop.current(); stop.current = watchForUpdates(reg); },
  });
  useEffect(() => {
    if (takeJustUpdated()) useHunter.getState().toast('System updated', 'cyan');
    return () => stop.current();
  }, []);
  // "Offline ready" is information only: it slips away by itself. An update waits for the user.
  useEffect(() => {
    if (!offlineReady || needRefresh) return;
    const t = setTimeout(() => setOfflineReady(false), OFFLINE_NOTE_MS);
    return () => clearTimeout(t);
  }, [offlineReady, needRefresh, setOfflineReady]);
  // Dev preview: /?update-demo shows the banner without a real new build.
  const demo = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('update-demo');
  if (demo === 'offline' && !needRefresh) return <UpdateBanner kind="offline" onUpdate={() => {}} onDismiss={() => history.replaceState(null, '', '/')} />;
  if (demo !== null && demo !== false && demo !== 'offline') return <UpdateBanner kind="update" updating={updating} onUpdate={() => setUpdating(true)} onDismiss={() => history.replaceState(null, '', '/')} />;
  if (!needRefresh && !offlineReady) return null;
  const update = () => { setUpdating(true); markUpdating(); void updateServiceWorker(true); };
  const dismiss = () => { setNeedRefresh(false); setOfflineReady(false); };
  return <UpdateBanner kind={needRefresh ? 'update' : 'offline'} updating={updating} onUpdate={update} onDismiss={dismiss} />;
}
