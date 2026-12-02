import { Settings as SettingsIcon, ShieldCheck } from '@/components/icons';
import { HunterProfile } from '@/components/character/HunterProfile';
import { LicenseCard } from '@/components/hunter/LicenseCard';
import { Attributes } from '@/components/hunter/Attributes';
import { SkillWeb } from '@/components/hunter/SkillWeb';
import { ShadowArmy } from '@/components/hunter/ShadowArmy';
import { RankPath } from '@/components/hunter/RankPath';
import { BodyPanel } from '@/components/hunter/BodyPanel';
import { BloodWork, GuardrailPanel, PRBoard } from '@/components/hunter/HealthPanels';
import { navigate } from '@/lib/router';
import { Button } from '@/components/Button';

export function HunterScreen() {
  return (
    <>
      <HunterProfile />
      <LicenseCard />
      <Attributes />
      <SkillWeb />
      <ShadowArmy />
      <RankPath />
      <BodyPanel />
      <PRBoard />
      <GuardrailPanel />
      <BloodWork />
      <div className="row">
        <Button style={{ flex: 1 }} onClick={() => navigate('settings')}><SettingsIcon size={16} style={{ verticalAlign: -3, marginRight: 6 }} />Settings</Button>
        <Button style={{ flex: 1 }} onClick={() => navigate('privacy')}><ShieldCheck size={16} style={{ verticalAlign: -3, marginRight: 6 }} />Privacy</Button>
      </div>
    </>
  );
}
