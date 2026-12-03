import { HunterProfile } from '@/components/character/HunterProfile';
import { LicenseCard } from '@/components/hunter/LicenseCard';
import { Attributes } from '@/components/hunter/Attributes';
import { SkillWeb } from '@/components/hunter/SkillWeb';
import { ShadowArmy } from '@/components/hunter/ShadowArmy';
import { RankPath } from '@/components/hunter/RankPath';
import { BodyPanel } from '@/components/hunter/BodyPanel';
import { BloodWork, GuardrailPanel, PRBoard } from '@/components/hunter/HealthPanels';
import { VitalsPanel } from '@/components/vitals/VitalsPanel';

/** Hunter page: the License on top, the profile below it, then vitals and the rest of the hunter's record. */
export function HunterScreen() {
  return (
    <>
      <LicenseCard />
      <HunterProfile />
      <VitalsPanel />
      <Attributes />
      <SkillWeb />
      <ShadowArmy />
      <RankPath />
      <BodyPanel />
      <PRBoard />
      <GuardrailPanel />
      <BloodWork />
    </>
  );
}
