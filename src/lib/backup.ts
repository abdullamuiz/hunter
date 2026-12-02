// Backup export/import of every Dexie table (schemaVersion 2). Photos are optional (base64).
import { db, DATA_TABLES, type DataTable } from '@/db/schema';

export const SCHEMA_VERSION = 2;

export interface Backup {
  schemaVersion: number;
  app: 'hunter-protocol';
  exportedAt: string;
  tables: Partial<Record<DataTable, unknown[]>>;
  photos?: { date: string; pose: string; dataUrl: string }[];
}

async function blobToDataUrl(b: Blob): Promise<string> {
  const buf = new Uint8Array(await b.arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
  return `data:${b.type || 'application/octet-stream'};base64,${btoa(bin)}`;
}

function dataUrlToBlob(url: string): Blob {
  const [head, data] = url.split(',');
  const type = head.match(/data:(.*?);/)?.[1] ?? 'application/octet-stream';
  const bin = atob(data);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type });
}

export async function exportAll(includePhotos = false, exportedAt = new Date().toISOString()): Promise<Backup> {
  const tables: Backup['tables'] = {};
  for (const t of DATA_TABLES) tables[t] = await db.table(t).toArray();
  const out: Backup = { schemaVersion: SCHEMA_VERSION, app: 'hunter-protocol', exportedAt, tables };
  if (includePhotos) {
    const photos = await db.photos.toArray();
    out.photos = await Promise.all(photos.map(async (p) => ({ date: p.date, pose: p.pose, dataUrl: await blobToDataUrl(p.blob) })));
  }
  return out;
}

export function validateBackup(x: unknown): x is Backup {
  const b = x as Backup;
  return !!b && typeof b === 'object' && b.app === 'hunter-protocol' && b.schemaVersion === SCHEMA_VERSION && typeof b.tables === 'object';
}

/** Replace all local data with the backup. Caller must have confirmed in-page first. */
export async function importAll(b: Backup): Promise<void> {
  if (!validateBackup(b)) throw new Error('Not a Hunter Protocol backup (schemaVersion 2).');
  await db.transaction('rw', [...DATA_TABLES.map((t) => db.table(t)), db.photos], async () => {
    for (const t of DATA_TABLES) {
      await db.table(t).clear();
      const rows = b.tables[t];
      if (rows?.length) await db.table(t).bulkPut(rows);
    }
    if (b.photos) {
      await db.photos.clear();
      await db.photos.bulkAdd(b.photos.map((p) => ({ date: p.date, pose: p.pose, blob: dataUrlToBlob(p.dataUrl) })));
    }
  });
}

export async function wipeAll(): Promise<void> {
  await db.transaction('rw', [...DATA_TABLES.map((t) => db.table(t)), db.photos, db.syncQueue], async () => {
    for (const t of [...DATA_TABLES, 'photos', 'syncQueue']) await db.table(t).clear();
  });
}
