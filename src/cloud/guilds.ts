// Firestore guild operations (only loaded when cloud is configured).
import { addDoc, arrayRemove, arrayUnion, collection, doc, getDoc, getDocs, limit, orderBy, query, setDoc, updateDoc } from 'firebase/firestore';
import { firebase } from './firebase';
import { inviteCode, react, validCode } from '@/engine/guild';
import { defaultRng } from '@/engine/loot';
import type { PublicCard } from './publicCard';

export interface GuildDoc { id: string; name: string; emblemColor: string; inviteCode: string; ownerUid: string; memberUids: string[] }
export interface FeedPost { id: string; type: string; uid: string; text: string; createdAt: number; reactions: Record<string, string>; targetUid?: string }
export interface DuelDoc { id: string; a: string; b: string; metric: string; weekKey: string; startDay: string; scores: Record<string, number>; status: 'active' | 'done' }
export interface GuildBundle { guild: GuildDoc; cards: Record<string, PublicCard>; raid: { damage: Record<string, number>; defeatedAt?: number } | null; feed: FeedPost[]; duels: DuelDoc[] }

const db = () => firebase().db;

export async function createGuild(uid: string, name: string, emblemColor: string): Promise<GuildDoc> {
  const code = inviteCode(defaultRng);
  const ref = doc(collection(db(), 'guilds'));
  const g = { name: name.trim().slice(0, 32), emblemColor, inviteCode: code, ownerUid: uid, memberUids: [uid], createdAt: Date.now() };
  await setDoc(ref, g);
  await setDoc(doc(db(), 'inviteCodes', code), { gid: ref.id });
  await setDoc(doc(db(), 'hunters', uid), { guildIds: arrayUnion(ref.id) }, { merge: true });
  return { id: ref.id, ...g };
}

export async function joinGuild(uid: string, code: string): Promise<string> {
  const c = code.toUpperCase();
  if (!validCode(c)) throw new Error('Invite codes are 6 letters/numbers');
  const inv = await getDoc(doc(db(), 'inviteCodes', c));
  if (!inv.exists()) throw new Error('No guild with that code');
  const gid = (inv.data() as { gid: string }).gid;
  await updateDoc(doc(db(), 'guilds', gid), { memberUids: arrayUnion(uid) });
  await setDoc(doc(db(), 'hunters', uid), { guildIds: arrayUnion(gid) }, { merge: true });
  return gid;
}

export async function leaveGuild(uid: string, gid: string) {
  await updateDoc(doc(db(), 'guilds', gid), { memberUids: arrayRemove(uid) });
  await setDoc(doc(db(), 'hunters', uid), { guildIds: arrayRemove(gid) }, { merge: true });
}

export async function removeMember(gid: string, memberUid: string) {
  await updateDoc(doc(db(), 'guilds', gid), { memberUids: arrayRemove(memberUid) });
}

export async function loadGuild(gid: string, weekKey: string): Promise<GuildBundle | null> {
  const g = await getDoc(doc(db(), 'guilds', gid));
  if (!g.exists()) return null;
  const guild = { id: g.id, ...(g.data() as Omit<GuildDoc, 'id'>) };
  const cards: Record<string, PublicCard> = {};
  await Promise.all(guild.memberUids.map(async (u) => {
    const c = await getDoc(doc(db(), 'hunters', u));
    if (c.exists()) cards[u] = c.data() as PublicCard;
  }));
  const raid = await getDoc(doc(db(), 'guilds', gid, 'raids', weekKey));
  const feedSnap = await getDocs(query(collection(db(), 'guilds', gid, 'feed'), orderBy('createdAt', 'desc'), limit(20)));
  const duelSnap = await getDocs(collection(db(), 'guilds', gid, 'duels'));
  return {
    guild, cards, raid: raid.exists() ? (raid.data() as GuildBundle['raid']) : null,
    feed: feedSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FeedPost, 'id'>) })),
    duels: duelSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DuelDoc, 'id'>) })),
  };
}

/** Write my absolute weekly damage (idempotent, re-sent after every reward event). */
export async function reportDamage(gid: string, weekKey: string, uid: string, damage: number) {
  await setDoc(doc(db(), 'guilds', gid, 'raids', weekKey), { damage: { [uid]: damage } }, { merge: true });
}

export async function postFeed(gid: string, uid: string, type: string, text: string, targetUid?: string) {
  await addDoc(collection(db(), 'guilds', gid, 'feed'), { type, uid, text, createdAt: Date.now(), reactions: {}, ...(targetUid ? { targetUid } : {}) });
}

export async function reactToPost(gid: string, post: FeedPost, uid: string, emoji: string) {
  await updateDoc(doc(db(), 'guilds', gid, 'feed', post.id), { reactions: react(post.reactions, uid, emoji) });
}

export async function challenge(gid: string, a: string, b: string, metric: string, weekKey: string, startDay: string) {
  await addDoc(collection(db(), 'guilds', gid, 'duels'), { a, b, metric, weekKey, startDay, scores: { [a]: 0, [b]: 0 }, status: 'active' });
}
