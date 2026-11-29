import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { STARTER_SERVERS } from '../data/cosmetics';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  Channel,
  ChatMessage,
  PresenceStatus,
  Server,
  UserPrivateInfo,
  UserProfile,
} from '../types/hiscord';

function sanitizeUsername(raw: string, uid: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 24);
  if (cleaned.length >= 3) return cleaned;
  return `user_${uid.slice(0, 6).toLowerCase().replace(/[^a-z0-9]/g, '0')}`;
}

function deterministicTag(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) % 10000;
  }
  return String(Math.abs(hash)).padStart(4, '0');
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || 'id';
}

export function getDmThreadId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;
}

export async function ensureUserProfile(firebaseUser: User): Promise<UserProfile> {
  const uid = firebaseUser.uid;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  if (snap.exists()) {
    const existing = snap.data() as UserProfile;
    try {
      await updateDoc(userRef, {
        status: existing.status === 'offline' ? 'online' : existing.status,
        lastSeen: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
    await ensureStarterServersJoined(existing);
    return existing;
  }

  const baseName = firebaseUser.email?.split('@')[0] || firebaseUser.displayName || 'hiscord_user';
  const username = sanitizeUsername(baseName, uid);
  const displayName = (firebaseUser.displayName || username).slice(0, 40);
  const tag = deterministicTag(uid);
  const avatarUrl = (firebaseUser.photoURL || '').slice(0, 79000);

  const newProfile = {
    uid,
    username,
    displayName,
    tag,
    avatarUrl,
    bannerId: 'aurora',
    bannerColor: '#5865f2',
    bio: 'Hanging out on Hiscord with all cosmetics unlocked.',
    customStatus: 'Vibing on Hiscord',
    status: 'online' as PresenceStatus,
    dpFilter: 'none',
    avatarDecoration: 'cosmic_orbit',
    nameplate: 'aurora_wave',
    profileEffect: 'sparkles',
    themeAccent: '#5865f2',
    badges: ['hiscord_nitro', 'early_supporter', 'hype_squad'],
    lastSeen: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, newProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
  }

  const privateRef = doc(db, 'users', uid, 'private', 'info');
  try {
    await setDoc(privateRef, {
      uid,
      email: (firebaseUser.email || '').slice(0, 200),
      soundEnabled: true,
      reducedMotion: false,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}/private/info`);
  }

  const createdSnap = await getDoc(userRef);
  const profile = createdSnap.data() as UserProfile;
  await ensureStarterServersJoined(profile);
  return profile;
}

export async function ensureStarterServersJoined(user: UserProfile): Promise<void> {
  for (const starter of STARTER_SERVERS) {
    const serverRef = doc(db, 'servers', starter.id);
    let sSnap;
    try {
      sSnap = await getDoc(serverRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `servers/${starter.id}`);
    }

    if (!sSnap.exists()) {
      try {
        await setDoc(serverRef, {
          id: starter.id,
          name: starter.name,
          description: starter.description,
          iconUrl: starter.iconUrl,
          bannerId: starter.bannerId,
          ownerId: user.uid,
          inviteCode: starter.inviteCode,
          isPublic: true,
          memberCount: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const batch = writeBatch(db);
        batch.set(doc(db, 'invites', starter.inviteCode), {
          code: starter.inviteCode,
          serverId: starter.id,
          serverName: starter.name,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
        });
        batch.set(doc(db, 'servers', starter.id, 'members', user.uid), {
          uid: user.uid,
          role: 'owner',
          nickname: '',
          joinedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'users', user.uid, 'joinedServers', starter.id), {
          serverId: starter.id,
          serverName: starter.name,
          iconUrl: starter.iconUrl,
          joinedAt: serverTimestamp(),
        });

        for (const ch of starter.channels) {
          batch.set(doc(db, 'servers', starter.id, 'channels', ch.id), {
            id: ch.id,
            name: ch.name,
            type: ch.type,
            category: ch.category,
            topic: ch.topic,
            order: ch.order,
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();

        const firstText = starter.channels.find((c) => c.type !== 'voice');
        if (firstText) {
          const msgRef = doc(collection(db, 'servers', starter.id, 'channels', firstText.id, 'messages'));
          await setDoc(msgRef, {
            id: msgRef.id,
            authorId: user.uid,
            authorName: user.displayName,
            authorAvatar: user.avatarUrl,
            authorNameplate: user.nameplate,
            authorDpFilter: user.dpFilter,
            authorDecoration: user.avatarDecoration,
            content: `Welcome to **${starter.name}**! Every nameplate, avatar decoration, and DP filter is unlocked—open Cosmetics Studio from the bottom dock to customize your look.`,
            replyToId: '',
            replyToAuthor: '',
            replyToSnippet: '',
            reactions: [],
            pinned: true,
            edited: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `servers/${starter.id}`);
      }
    } else {
      const memberRef = doc(db, 'servers', starter.id, 'members', user.uid);
      let mSnap;
      try {
        mSnap = await getDoc(memberRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `servers/${starter.id}/members/${user.uid}`);
      }

      if (!mSnap.exists()) {
        const sData = sSnap.data() as Server;
        await joinServerRecord(user, sData);
      }
    }
  }
}

export async function joinServerRecord(user: UserProfile, server: Server): Promise<void> {
  const memberRef = doc(db, 'servers', server.id, 'members', user.uid);
  const joinedRef = doc(db, 'users', user.uid, 'joinedServers', server.id);
  const serverRef = doc(db, 'servers', server.id);

  try {
    const mSnap = await getDoc(memberRef);
    if (mSnap.exists()) {
      await setDoc(joinedRef, {
        serverId: server.id,
        serverName: server.name.slice(0, 60),
        iconUrl: server.iconUrl.slice(0, 79000),
        joinedAt: serverTimestamp(),
      });
      return;
    }

    await setDoc(memberRef, {
      uid: user.uid,
      role: 'member',
      nickname: '',
      joinedAt: serverTimestamp(),
    });
    await setDoc(joinedRef, {
      serverId: server.id,
      serverName: server.name.slice(0, 60),
      iconUrl: server.iconUrl.slice(0, 79000),
      joinedAt: serverTimestamp(),
    });
    await updateDoc(serverRef, {
      memberCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `servers/${server.id}/members/${user.uid}`);
  }
}

export async function joinServerByInviteCode(user: UserProfile, rawCode: string): Promise<Server> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (code.length < 4) {
    throw new Error('Invite code must be at least 4 characters.');
  }
  const inviteRef = doc(db, 'invites', code);
  let invSnap;
  try {
    invSnap = await getDoc(inviteRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `invites/${code}`);
  }
  if (!invSnap.exists()) {
    throw new Error(`No server found for invite code "${code}".`);
  }
  const { serverId } = invSnap.data() as { serverId: string };

  // Create member first if private server requires membership before reading server doc
  const memberRef = doc(db, 'servers', serverId, 'members', user.uid);
  try {
    const mSnap = await getDoc(memberRef);
    if (!mSnap.exists()) {
      await setDoc(memberRef, {
        uid: user.uid,
        role: 'member',
        nickname: '',
        joinedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'servers', serverId), {
        memberCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    const serverSnap = await getDoc(doc(db, 'servers', serverId));
    if (!serverSnap.exists()) {
      throw new Error('That server no longer exists.');
    }
    const server = serverSnap.data() as Server;
    await setDoc(doc(db, 'users', user.uid, 'joinedServers', server.id), {
      serverId: server.id,
      serverName: server.name.slice(0, 60),
      iconUrl: server.iconUrl.slice(0, 79000),
      joinedAt: serverTimestamp(),
    });
    return server;
  } catch (err) {
    if (err instanceof Error && err.message.includes('no longer exists')) throw err;
    handleFirestoreError(err, OperationType.WRITE, `invites/${code}`);
  }
}

export async function createServer(
  owner: UserProfile,
  name: string,
  description: string,
  isPublic: boolean,
  iconUrl = ''
): Promise<Server> {
  const cleanName = name.trim().slice(0, 60);
  if (!cleanName) throw new Error('Server name is required.');

  const serverRef = doc(collection(db, 'servers'));
  const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

  try {
    await setDoc(serverRef, {
      id: serverRef.id,
      name: cleanName,
      description: description.trim().slice(0, 240),
      iconUrl: iconUrl.slice(0, 79000),
      bannerId: 'cobalt_mesh',
      ownerId: owner.uid,
      inviteCode,
      isPublic,
      memberCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    batch.set(doc(db, 'invites', inviteCode), {
      code: inviteCode,
      serverId: serverRef.id,
      serverName: cleanName,
      ownerId: owner.uid,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'servers', serverRef.id, 'members', owner.uid), {
      uid: owner.uid,
      role: 'owner',
      nickname: '',
      joinedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', owner.uid, 'joinedServers', serverRef.id), {
      serverId: serverRef.id,
      serverName: cleanName,
      iconUrl: iconUrl.slice(0, 79000),
      joinedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'servers', serverRef.id, 'channels', 'general'), {
      id: 'general',
      name: 'general',
      type: 'text',
      category: 'TEXT CHANNELS',
      topic: `Welcome to ${cleanName}!`,
      order: 0,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'servers', serverRef.id, 'channels', 'voice-lounge'), {
      id: 'voice-lounge',
      name: 'lounge',
      type: 'voice',
      category: 'VOICE CHANNELS',
      topic: 'Drop in for voice chat.',
      order: 1,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    const created = await getDoc(serverRef);
    return created.data() as Server;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `servers/${serverRef.id}`);
  }
}

export async function createChannel(
  serverId: string,
  name: string,
  type: Channel['type'],
  category: string,
  topic: string,
  order: number
): Promise<void> {
  const cleanName = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'new-channel';
  const chRef = doc(collection(db, 'servers', serverId, 'channels'));
  try {
    await setDoc(chRef, {
      id: chRef.id,
      name: cleanName,
      type,
      category: (category.trim() || (type === 'voice' ? 'VOICE CHANNELS' : 'TEXT CHANNELS')).slice(0, 40),
      topic: topic.trim().slice(0, 200),
      order: Math.max(0, Math.min(1000, order)),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `servers/${serverId}/channels/${chRef.id}`);
  }
}

export async function updateUserCosmetics(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      | 'username'
      | 'displayName'
      | 'tag'
      | 'avatarUrl'
      | 'bannerId'
      | 'bannerColor'
      | 'bio'
      | 'customStatus'
      | 'status'
      | 'dpFilter'
      | 'avatarDecoration'
      | 'nameplate'
      | 'profileEffect'
      | 'themeAccent'
      | 'badges'
    >
  >
): Promise<void> {
  const sanitized: Record<string, unknown> = {
    lastSeen: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (updates.username !== undefined) {
    sanitized.username = sanitizeUsername(updates.username, uid);
  }
  if (updates.displayName !== undefined) {
    sanitized.displayName = (updates.displayName.trim() || 'User').slice(0, 40);
  }
  if (updates.tag !== undefined) {
    const cleanTag = updates.tag.replace(/[^0-9]/g, '').padStart(4, '0').slice(0, 4);
    sanitized.tag = cleanTag;
  }
  if (updates.avatarUrl !== undefined) {
    sanitized.avatarUrl = updates.avatarUrl.slice(0, 79000);
  }
  if (updates.bannerId !== undefined) sanitized.bannerId = updates.bannerId.slice(0, 40);
  if (updates.bannerColor !== undefined) sanitized.bannerColor = updates.bannerColor.slice(0, 16);
  if (updates.bio !== undefined) sanitized.bio = updates.bio.slice(0, 190);
  if (updates.customStatus !== undefined) sanitized.customStatus = updates.customStatus.slice(0, 80);
  if (updates.status !== undefined) sanitized.status = updates.status;
  if (updates.dpFilter !== undefined) sanitized.dpFilter = updates.dpFilter.slice(0, 40);
  if (updates.avatarDecoration !== undefined) sanitized.avatarDecoration = updates.avatarDecoration.slice(0, 40);
  if (updates.nameplate !== undefined) sanitized.nameplate = updates.nameplate.slice(0, 40);
  if (updates.profileEffect !== undefined) sanitized.profileEffect = updates.profileEffect.slice(0, 40);
  if (updates.themeAccent !== undefined) sanitized.themeAccent = updates.themeAccent.slice(0, 16);
  if (updates.badges !== undefined) sanitized.badges = updates.badges.slice(0, 8);

  try {
    await updateDoc(doc(db, 'users', uid), sanitized);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updatePresence(uid: string, status: PresenceStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      status,
      lastSeen: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateUserPrivateSettings(
  uid: string,
  updates: Partial<Pick<UserPrivateInfo, 'soundEnabled' | 'reducedMotion'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/private/info`);
  }
}

export async function sendFriendRequestByQuery(
  fromUser: UserProfile,
  targetInput: string
): Promise<{ targetName: string }> {
  const cleaned = targetInput.trim().toLowerCase();
  if (!cleaned) throw new Error('Enter a Hiscord username (e.g., alex or alex#1234).');

  const [rawUser, rawTag] = cleaned.split('#');
  const usersRef = collection(db, 'users');

  let target: UserProfile | null = null;
  try {
    const q = query(usersRef, where('username', '==', rawUser), limit(10));
    const snap = await getDocs(q);
    const matches = snap.docs.map((d) => d.data() as UserProfile);
    if (rawTag) {
      target = matches.find((u) => u.tag === rawTag) ?? matches[0] ?? null;
    } else {
      target = matches[0] ?? null;
    }

    if (!target) {
      const allSnap = await getDocs(query(usersRef, limit(50)));
      const allUsers = allSnap.docs.map((d) => d.data() as UserProfile);
      target =
        allUsers.find(
          (u) =>
            u.username.toLowerCase() === rawUser ||
            u.displayName.toLowerCase() === cleaned ||
            `${u.username}#${u.tag}` === cleaned
        ) ?? null;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }

  if (!target) {
    throw new Error(`Hm, didn't find anyone named "${targetInput}". Check the spelling or pick them from the Hiscord Directory below!`);
  }
  return sendFriendRequestToUser(fromUser, target);
}

export async function sendFriendRequestToUser(
  fromUser: UserProfile,
  target: UserProfile
): Promise<{ targetName: string }> {
  if (target.uid === fromUser.uid) {
    throw new Error("You can't send a friend request to yourself.");
  }

  const forwardId = `${fromUser.uid}_${target.uid}`;
  const reverseId = `${target.uid}_${fromUser.uid}`;

  try {
    const [fSnap, rSnap] = await Promise.all([
      getDoc(doc(db, 'friendRequests', forwardId)),
      getDoc(doc(db, 'friendRequests', reverseId)),
    ]);

    if (fSnap.exists()) {
      const data = fSnap.data();
      if (data.status === 'accepted') throw new Error(`You are already friends with ${target.displayName}.`);
      if (data.status === 'pending') throw new Error(`Friend request already sent to ${target.displayName}.`);
      await deleteDoc(doc(db, 'friendRequests', forwardId));
    }

    if (rSnap.exists()) {
      const data = rSnap.data();
      if (data.status === 'accepted') throw new Error(`You are already friends with ${target.displayName}.`);
      if (data.status === 'pending') {
        await respondFriendRequest(reverseId, 'accepted', fromUser, target);
        return { targetName: target.displayName };
      }
    }

    await setDoc(doc(db, 'friendRequests', forwardId), {
      id: forwardId,
      fromUid: fromUser.uid,
      fromUsername: fromUser.username,
      fromDisplayName: fromUser.displayName,
      fromAvatarUrl: fromUser.avatarUrl.slice(0, 79000),
      toUid: target.uid,
      toUsername: target.username,
      toDisplayName: target.displayName,
      toAvatarUrl: target.avatarUrl.slice(0, 79000),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return { targetName: target.displayName };
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('already') || err.message.includes("can't"))
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `friendRequests/${forwardId}`);
  }
}

export async function respondFriendRequest(
  requestId: string,
  status: 'accepted' | 'declined',
  currentUser?: UserProfile,
  otherUser?: UserProfile
): Promise<void> {
  const reqRef = doc(db, 'friendRequests', requestId);
  try {
    await updateDoc(reqRef, {
      status,
      updatedAt: serverTimestamp(),
    });
    if (status === 'accepted' && currentUser && otherUser) {
      await openOrCreateDmThread(currentUser.uid, otherUser.uid);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `friendRequests/${requestId}`);
  }
}

export async function removeFriendEdge(requestId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `friendRequests/${requestId}`);
  }
}

export async function openOrCreateDmThread(uidA: string, uidB: string): Promise<string> {
  const threadId = getDmThreadId(uidA, uidB);
  const threadRef = doc(db, 'dmThreads', threadId);
  try {
    const snap = await getDoc(threadRef);
    if (!snap.exists()) {
      const participants = uidA < uidB ? [uidA, uidB] : [uidB, uidA];
      await setDoc(threadRef, {
        id: threadId,
        participants,
        lastMessageText: '',
        lastMessageAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return threadId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `dmThreads/${threadId}`);
  }
}

export type MessageTarget =
  | { kind: 'channel'; serverId: string; channelId: string }
  | { kind: 'dm'; threadId: string };

function getMessagesCollectionPath(target: MessageTarget): string {
  return target.kind === 'channel'
    ? `servers/${target.serverId}/channels/${target.channelId}/messages`
    : `dmThreads/${target.threadId}/messages`;
}

export async function sendMessage(
  target: MessageTarget,
  author: UserProfile,
  content: string,
  replyTo?: ChatMessage | null
): Promise<void> {
  const trimmed = content.trim().slice(0, 2000);
  if (!trimmed) return;

  const colPath = getMessagesCollectionPath(target);
  const msgRef = doc(collection(db, colPath));

  try {
    await setDoc(msgRef, {
      id: msgRef.id,
      authorId: author.uid,
      authorName: author.displayName.slice(0, 40),
      authorAvatar: author.avatarUrl.slice(0, 79000),
      authorNameplate: author.nameplate.slice(0, 40),
      authorDpFilter: author.dpFilter.slice(0, 40),
      authorDecoration: author.avatarDecoration.slice(0, 40),
      content: trimmed,
      replyToId: replyTo ? replyTo.id.slice(0, 128) : '',
      replyToAuthor: replyTo ? replyTo.authorName.slice(0, 40) : '',
      replyToSnippet: replyTo ? replyTo.content.slice(0, 120) : '',
      reactions: [],
      pinned: false,
      edited: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (target.kind === 'dm') {
      await updateDoc(doc(db, 'dmThreads', target.threadId), {
        lastMessageText: trimmed.slice(0, 200),
        lastMessageAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${colPath}/${msgRef.id}`);
  }
}

export async function editMessage(
  target: MessageTarget,
  messageId: string,
  newContent: string
): Promise<void> {
  const trimmed = newContent.trim().slice(0, 2000);
  if (!trimmed) return;
  const colPath = getMessagesCollectionPath(target);
  try {
    await updateDoc(doc(db, colPath, messageId), {
      content: trimmed,
      edited: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${colPath}/${messageId}`);
  }
}

export async function deleteMessage(target: MessageTarget, messageId: string): Promise<void> {
  const colPath = getMessagesCollectionPath(target);
  try {
    await deleteDoc(doc(db, colPath, messageId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${colPath}/${messageId}`);
  }
}

export async function toggleReaction(
  target: MessageTarget,
  message: ChatMessage,
  emoji: string,
  uid: string
): Promise<void> {
  const token = `${emoji}:${uid}`;
  const current = Array.isArray(message.reactions) ? [...message.reactions] : [];
  const idx = current.indexOf(token);
  if (idx >= 0) {
    current.splice(idx, 1);
  } else if (current.length < 50) {
    current.push(token);
  }
  const colPath = getMessagesCollectionPath(target);
  try {
    await updateDoc(doc(db, colPath, message.id), {
      reactions: current,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${colPath}/${message.id}`);
  }
}

export async function togglePinMessage(
  serverId: string,
  channelId: string,
  messageId: string,
  pinned: boolean
): Promise<void> {
  const path = `servers/${serverId}/channels/${channelId}/messages/${messageId}`;
  try {
    await updateDoc(doc(db, path), {
      pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function setVoiceState(
  serverId: string,
  channelId: string,
  user: UserProfile,
  state: { muted: boolean; deafened: boolean; speaking: boolean; videoOn: boolean }
): Promise<void> {
  const path = `servers/${serverId}/voiceStates/${user.uid}`;
  try {
    await setDoc(doc(db, path), {
      uid: user.uid,
      channelId,
      displayName: user.displayName.slice(0, 40),
      avatarUrl: user.avatarUrl.slice(0, 79000),
      dpFilter: user.dpFilter.slice(0, 40),
      avatarDecoration: user.avatarDecoration.slice(0, 40),
      muted: state.muted,
      deafened: state.deafened,
      speaking: state.speaking,
      videoOn: state.videoOn,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function clearVoiceState(serverId: string, uid: string): Promise<void> {
  const path = `servers/${serverId}/voiceStates/${uid}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
