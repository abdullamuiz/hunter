// Firestore security rules (docs/MULTIPLAYER.md §6). Run with: npm run test:rules (needs Java for the emulator).
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';

let env: RulesTestEnvironment;
const card = (guildIds: string[]) => ({ hunterName: 'X', level: 3, weeklyXp: 100, rank: 'E', guildIds });

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-hunter', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
afterAll(async () => env?.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/muiz'), { profile: { hunterName: 'Muiz' } });
    await setDoc(doc(db, 'users/muiz/private/days/entries/2026-12-05'), { cups: 8 });
    await setDoc(doc(db, 'hunters/muiz'), card(['g1']));
    await setDoc(doc(db, 'hunters/ali'), card(['g1']));
    await setDoc(doc(db, 'hunters/stranger'), card(['g2']));
    await setDoc(doc(db, 'guilds/g1'), { name: 'Reef Raiders', ownerUid: 'muiz', memberUids: ['muiz', 'ali'], inviteCode: 'REEF7Q' });
  });
});

const as = (uid: string) => env.authenticatedContext(uid).firestore();

describe('private data is owner-only', () => {
  it('owner reads and writes their private data', async () => {
    await assertSucceeds(getDoc(doc(as('muiz'), 'users/muiz/private/days/entries/2026-12-05')));
    await assertSucceeds(setDoc(doc(as('muiz'), 'users/muiz/private/body/entries/1'), { weightKg: 85.6 }));
  });
  it('a guild-mate cannot read private data', async () => {
    await assertFails(getDoc(doc(as('ali'), 'users/muiz')));
    await assertFails(getDoc(doc(as('ali'), 'users/muiz/private/days/entries/2026-12-05')));
  });
  it('signed-out users cannot read anything', async () => {
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'hunters/muiz')));
  });
});

describe('public hunter cards', () => {
  it('guild-mates can read each other’s card', async () => {
    await assertSucceeds(getDoc(doc(as('ali'), 'hunters/muiz')));
  });
  it('non-members cannot read the card', async () => {
    await assertFails(getDoc(doc(as('stranger'), 'hunters/muiz')));
  });
  it('the card can never carry body metrics', async () => {
    await assertFails(setDoc(doc(as('muiz'), 'hunters/muiz'), { ...card(['g1']), weightKg: 85 }));
    await assertSucceeds(setDoc(doc(as('muiz'), 'hunters/muiz'), card(['g1'])));
  });
  it('nobody else can write my card', async () => {
    await assertFails(setDoc(doc(as('ali'), 'hunters/muiz'), card(['g1'])));
  });
});

describe('guild membership', () => {
  it('members read the guild; non-members cannot', async () => {
    await assertSucceeds(getDoc(doc(as('ali'), 'guilds/g1')));
    await assertFails(getDoc(doc(as('stranger'), 'guilds/g1')));
  });
  it('a user can join only themselves', async () => {
    await assertSucceeds(updateDoc(doc(as('stranger'), 'guilds/g1'), { memberUids: arrayUnion('stranger') }));
  });
  it('a member cannot add someone else', async () => {
    await assertFails(updateDoc(doc(as('ali'), 'guilds/g1'), { memberUids: arrayUnion('stranger') }));
  });
  it('a member can leave (remove only themselves)', async () => {
    await assertSucceeds(updateDoc(doc(as('ali'), 'guilds/g1'), { memberUids: arrayRemove('ali') }));
  });
  it('a non-owner cannot remove another member or rename the guild', async () => {
    await assertFails(updateDoc(doc(as('ali'), 'guilds/g1'), { memberUids: arrayRemove('muiz') }));
    await assertFails(updateDoc(doc(as('ali'), 'guilds/g1'), { name: 'Hijacked' }));
  });
  it('creating a guild requires being its owner and only member', async () => {
    await assertSucceeds(setDoc(doc(as('ali'), 'guilds/g9'), { name: 'A', ownerUid: 'ali', memberUids: ['ali'], inviteCode: 'ABCDEF' }));
    await assertFails(setDoc(doc(as('ali'), 'guilds/g8'), { name: 'B', ownerUid: 'muiz', memberUids: ['ali'], inviteCode: 'ABCDEG' }));
  });
});
