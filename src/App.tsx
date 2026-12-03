import { lazy, Suspense, useEffect, useState } from 'react';
import { useHunter } from './store/useHunter';
import { useRoute, type Screen } from './lib/router';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { OverlayHost } from './components/Overlay';
import { ToastHost } from './components/Toast';
import { Emblem } from './components/Emblem';
import { ReminderBanner } from './components/ReminderBanner';
import { QuestAlerts, useZoneTheme } from './components/QuestAlerts';
import { UpdatePrompt } from './components/UpdatePrompt';
import { QuickSettings } from './components/QuickSettings';
import { ProfileRepair } from './components/ProfileRepair';
import { isCloudConfigured } from './cloud/config';
import { QuestScreen } from './screens/Quest';
import { GatesScreen } from './screens/Gates';
import { VitalsScreen } from './screens/Vitals';
import { HunterScreen } from './screens/Hunter';
import { GuildScreen } from './screens/Guild';
import { ShopScreen } from './screens/Shop';
import { SettingsScreen } from './screens/Settings';
import { CreditsScreen } from './screens/Credits';
import { PrivacyScreen } from './screens/Privacy';
import { OnboardingScreen } from './screens/Onboarding';
import { IntroSplash } from './components/IntroSplash';

const DevComponents = lazy(() => import('./screens/DevComponents'));
const DevCharacter = lazy(() => import('./screens/DevCharacter'));
const DevPenalty = lazy(() => import('./screens/DevPenalty'));
const DevForm = lazy(() => import('./screens/DevForm'));

const NAV_TAB: Partial<Record<Screen, Screen>> = { shop: 'hunter', settings: 'hunter', credits: 'hunter', privacy: 'hunter' };

/** Rollover on start, every 60 s and when the app becomes visible again. */
function useGameClock() {
  const init = useHunter((s) => s.init);
  useEffect(() => {
    if (isCloudConfigured()) void import('./cloud/runtime').then((m) => m.startCloud());
  }, []);
  const tick = useHunter((s) => s.tick);
  useEffect(() => {
    void init();
    const id = setInterval(() => void tick(), 60_000);
    const vis = () => document.visibilityState === 'visible' && void tick();
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [init, tick]);
}

function ScreenFor({ screen, joinCode }: { screen: Screen; joinCode?: string }) {
  switch (screen) {
    case 'gates': return <GatesScreen />;
    case 'vitals': return <VitalsScreen />;
    case 'hunter': return <HunterScreen />;
    case 'guild': return <GuildScreen joinCode={joinCode} />;
    case 'shop': return <ShopScreen />;
    case 'settings': return <SettingsScreen />;
    case 'credits': return <CreditsScreen />;
    case 'privacy': return <PrivacyScreen />;
    default: return <QuestScreen />;
  }
}

export function App() {
  useGameClock();
  useZoneTheme();
  const ready = useHunter((s) => s.ready);
  const onboarded = useHunter((s) => s.profile.onboardingDone);
  const route = useRoute();
  const [introDone, setIntroDone] = useState(false);

  if (route.screen === 'dev' && import.meta.env.DEV) {
    return (
      <Suspense fallback={null}>
        {location.pathname === '/dev/character' ? <DevCharacter /> : location.pathname === '/dev/penalty' ? <DevPenalty /> : location.pathname === '/dev/form' ? <DevForm /> : <DevComponents />}
      </Suspense>
    );
  }
  if (!ready) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }} aria-busy="true">
        <div className="center"><Emblem size={64} /><p className="mono c-muted">[SYSTEM] Loading…</p></div>
      </div>
    );
  }
  const intro = introDone ? null : <IntroSplash mode={onboarded ? 'short' : 'full'} onDone={() => setIntroDone(true)} />;
  if (!onboarded) return (<><OnboardingScreen />{intro}<ToastHost /></>);
  return (
    <>
      <a href="#main" className="sr-only">Skip to content</a>
      <Header />
      <main id="main" className="app-main">
        <div className="wrap">
          <ProfileRepair />
          <QuestAlerts />
          <ReminderBanner />
          <ScreenFor screen={route.screen} joinCode={route.joinCode} />
        </div>
      </main>
      <BottomNav active={NAV_TAB[route.screen] ?? route.screen} />
      <OverlayHost />
      <ToastHost />
      <QuickSettings />
      <UpdatePrompt />
      {intro}
    </>
  );
}
