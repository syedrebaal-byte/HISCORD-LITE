import type { Timestamp } from 'firebase/firestore';

export type PresenceStatus = 'online' | 'idle' | 'dnd' | 'offline';

export interface UserProfile {
  uid: string;
  username: string;
  displayName: string;
  tag: string;
  avatarUrl: string;
  bannerId: string;
  bannerColor: string;
  bio: string;
  customStatus: string;
  status: PresenceStatus;
  dpFilter: string;
  avatarDecoration: string;
  nameplate: string;
  profileEffect: string;
  themeAccent: string;
  badges: string[];
  lastSeen: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  soundEnabled: boolean;
  reducedMotion: boolean;
  updatedAt: Timestamp;
}

export interface JoinedServer {
  serverId: string;
  serverName: string;
  iconUrl: string;
  joinedAt: Timestamp;
}

export interface FriendRequest {
  id: string;
  fromUid: string;
  fromUsername: string;
  fromDisplayName: string;
  fromAvatarUrl: string;
  toUid: string;
  toUsername: string;
  toDisplayName: string;
  toAvatarUrl: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface DmThread {
  id: string;
  participants: string[];
  lastMessageText: string;
  lastMessageAt: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ChatMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorNameplate: string;
  authorDpFilter: string;
  authorDecoration: string;
  content: string;
  replyToId: string;
  replyToAuthor: string;
  replyToSnippet: string;
  reactions: string[]; // format: "emoji:uid"
  pinned: boolean;
  edited: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Server {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  bannerId: string;
  ownerId: string;
  inviteCode: string;
  isPublic: boolean;
  memberCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ServerMember {
  uid: string;
  role: 'owner' | 'admin' | 'member';
  nickname: string;
  joinedAt: Timestamp;
}

export interface Channel {
  id: string;
  name: string;
  type: 'text' | 'voice' | 'announcement';
  category: string;
  topic: string;
  order: number;
  createdAt: Timestamp;
}

export interface VoiceState {
  uid: string;
  channelId: string;
  displayName: string;
  avatarUrl: string;
  dpFilter: string;
  avatarDecoration: string;
  muted: boolean;
  deafened: boolean;
  speaking: boolean;
  videoOn: boolean;
  updatedAt: Timestamp;
}
