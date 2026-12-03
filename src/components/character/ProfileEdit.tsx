import { useRef, useState } from 'react';
import { Sheet } from '@/components/Sheet';
import { Button } from '@/components/Button';
import { TextField } from '@/screens/onboarding/fields';
import { cleanUsername, resizeImage, validUsername } from '@/lib/avatar';
import { useHunter } from '@/store/useHunter';
import { currentForm } from '@/store/selectors';
import { HunterAvatar } from './HunterAvatar';

/** Edit hunter name, @username and profile picture (photo or hunter portrait). */
export function ProfileEdit({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useHunter();
  const [name, setName] = useState(s.profile.hunterName);
  const [user, setUser] = useState(s.profile.username ?? '');
  const [photo, setPhoto] = useState(s.profile.avatarPhoto);
  const file = useRef<HTMLInputElement>(null);
  const form = currentForm(s.snapshot());
  const ok = name.trim().length > 0 && (user === '' || validUsername(user));
  const save = async () => {
    await s.updateProfile({ hunterName: name.trim(), username: user || undefined, avatarPhoto: photo });
    s.toast('Profile updated', 'teal');
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="EDIT PROFILE">
      <div className="center" style={{ marginBottom: 10 }}>
        <HunterAvatar photo={photo} sex={s.profile.sex} build={form.build} rank={s.game.rank} size={96} label="Profile picture preview" />
      </div>
      <div className="row">
        <Button style={{ flex: 1 }} onClick={() => file.current?.click()}>Upload photo</Button>
        <Button style={{ flex: 1 }} disabled={!photo} onClick={() => setPhoto(undefined)}>Use my hunter</Button>
      </div>
      <input ref={file} type="file" accept="image/*" hidden aria-label="Choose a profile photo"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) void resizeImage(f).then(setPhoto); }} />
      <p className="note">Your photo stays on this device. Friends see your hunter portrait.</p>
      <TextField label="Hunter name" value={name} onChange={setName} />
      <TextField label="Username" value={user} placeholder="e.g. shadow_hunter" onChange={(v) => setUser(cleanUsername(v))} />
      {user !== '' && !validUsername(user) && <p className="mono c-red" style={{ fontSize: 11 }}>[SYSTEM] 3–20 characters: a–z, 0–9, _ or .</p>}
      <Button variant="primary" full style={{ marginTop: 12 }} disabled={!ok} onClick={() => void save()}>Save</Button>
    </Sheet>
  );
}
