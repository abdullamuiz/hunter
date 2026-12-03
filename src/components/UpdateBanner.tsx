import { OfflinePin, Upgrade } from './icons';

export type UpdateKind = 'update' | 'offline';

/** Top-of-screen System notice: a new version is ready (Update / Later) or the app can now work offline (OK). */
export function UpdateBanner({ kind, updating = false, onUpdate, onDismiss }: {
  kind: UpdateKind; updating?: boolean; onUpdate: () => void; onDismiss: () => void;
}) {
  const up = kind === 'update';
  const Ico = up ? Upgrade : OfflinePin;
  return (
    <div className="upd" role={up ? 'alert' : 'status'} aria-live="polite">
      <div className="upd-in">
        <span className="upd-ic" aria-hidden="true"><Ico size={22} /></span>
        <div className="upd-tx">
          <b>{up ? 'SYSTEM UPDATE' : 'OFFLINE READY'}</b>
          <span>{up ? 'A new version of the System is ready. Your progress stays on this device.' : 'The System now works without a connection.'}</span>
        </div>
        <div className="upd-ac">
          {up && <button type="button" className="btn p sm" disabled={updating} onClick={onUpdate}>{updating ? 'Updating…' : 'Update'}</button>}
          <button type="button" className="btn sm" disabled={updating} onClick={onDismiss}>{up ? 'Later' : 'OK'}</button>
        </div>
      </div>
    </div>
  );
}
