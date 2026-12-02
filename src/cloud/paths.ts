// Maps local sync-queue paths to Firestore document paths (even segment counts). Private data only under users/{uid}.
export type DocTarget = { doc: string; field?: string };

const TOP_FIELDS = ['profile', 'settings', 'game'] as const;

export function docPathFor(uid: string, queuePath: string): DocTarget {
  if ((TOP_FIELDS as readonly string[]).includes(queuePath)) return { doc: `users/${uid}`, field: queuePath };
  const m = queuePath.match(/^private\/(days|body|journal|fasts|sessions)\/([^/]+)$/);
  if (!m) throw new Error(`Unknown sync path: ${queuePath}`);
  return { doc: `users/${uid}/private/${m[1]}/entries/${m[2]}` };
}

export const PRIVATE_KINDS = ['days', 'body', 'journal', 'fasts', 'sessions'] as const;
export const privateCollection = (uid: string, kind: (typeof PRIVATE_KINDS)[number]) => `users/${uid}/private/${kind}/entries`;
export const hunterDoc = (uid: string) => `hunters/${uid}`;
