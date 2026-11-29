import React from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  Compass,
  Hash,
  Headphones,
  HeadphoneOff,
  LogOut,
  Megaphone,
  Menu,
  Mic,
  MicOff,
  Moon,
  PhoneOff,
  Plus,
  Settings,
  Sparkles,
  Sun,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { AuthLanding } from './components/AuthLanding';
import { AvatarWithEffects } from './components/AvatarWithEffects';
import { ChatArea } from './components/ChatArea';
import { CosmeticsStudioModal } from './components/CosmeticsStudioModal';
import { FriendsView } from './components/FriendsView';
import { NameplateRow } from './components/NameplateRow';
import {
  CreateChannelModal,
  CreateOrJoinServerModal,
  DiscoverServersView,
  InviteModal,
} from './components/ServerModals';
import { UserProfileModal } from './components/UserProfileModal';
import { VoiceRoomStage } from './components/VoiceRoomStage';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  clearVoiceState,
  createChannel,
  createServer,
  deleteMessage,
  editMessage,
  ensureUserProfile,
  joinServerByInviteCode,
  joinServerRecord,
  openOrCreateDmThread,
  removeFriendEdge,
  respondFriendRequest,
  sendFriendRequestByQuery,
  sendFriendRequestToUser,
  sendMessage,
  setVoiceState,
  togglePinMessage,
  toggleReaction,
  updatePresence,
  updateUserCosmetics,
  updateUserPrivateSettings,
} from './services/hiscordService';
import type {
  Channel,
  ChatMessage,
  DmThread,
  FriendRequest,
  JoinedServer,
  PresenceStatus,
  Server,
  ServerMember,
  UserPrivateInfo,
  UserProfile,
  VoiceState,
} from './types/hiscord';
import { hiscordSounds } from './utils/sounds';

type NavMode = 'friends' | 'dm' | 'server' | 'discover';

export default function App() {
  const [authReady, setAuthReady] = React.useState(false);
  const [currentUser, setCurrentUser] = React.useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = React.useState<UserPrivateInfo | null>(null);
  const [allUsers, setAllUsers] = React.useState<UserProfile[]>([]);
  const [joinedServers, setJoinedServers] = React.useState<JoinedServer[]>([]);
  const [publicServers, setPublicServers] = React.useState<Server[]>([]);
  const [serverDetailsMap, setServerDetailsMap] = React.useState<Map<string, Server>>(new Map());
  const [incomingRequests, setIncomingRequests] = React.useState<FriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = React.useState<FriendRequest[]>([]);
  const [dmThreads, setDmThreads] = React.useState<DmThread[]>([]);

  const [navMode, setNavMode] = React.useState<NavMode>('friends');
  const [activeServerId, setActiveServerId] = React.useState<string | null>(null);
  const [activeChannelId, setActiveChannelId] = React.useState<string | null>(null);
  const [activeDmId, setActiveDmId] = React.useState<string | null>(null);

  const [channels, setChannels] = React.useState<Channel[]>([]);
  const [members, setMembers] = React.useState<ServerMember[]>([]);
  const [voiceStates, setVoiceStates] = React.useState<VoiceState[]>([]);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);

  // Voice connection state
  const [activeVoice, setActiveVoice] = React.useState<{
    serverId: string;
    serverName: string;
    channel: Channel;
  } | null>(null);
  const [muted, setMuted] = React.useState(false);
  const [deafened, setDeafened] = React.useState(false);
  const [videoOn, setVideoOn] = React.useState(false);
  const [localSpeaking, setLocalSpeaking] = React.useState(false);
  const [localVideoStream, setLocalVideoStream] = React.useState<MediaStream | null>(null);

  // UI & Modals
  const [showMemberList, setShowMemberList] = React.useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = React.useState(false);
  const [cosmeticsOpen, setCosmeticsOpen] = React.useState(false);
  const [serverModalOpen, setServerModalOpen] = React.useState(false);
  const [channelModalOpen, setChannelModalOpen] = React.useState(false);
  const [inviteModalOpen, setInviteModalOpen] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [inspectedProfile, setInspectedProfile] = React.useState<UserProfile | null>(null);
  const [darkMode, setDarkMode] = React.useState(true);

  const soundEnabled = privateInfo?.soundEnabled ?? true;

  const userMap = React.useMemo(() => {
    const map = new Map<string, UserProfile>();
    allUsers.forEach((u) => map.set(u.uid, u));
    if (currentUser) map.set(currentUser.uid, currentUser);
    return map;
  }, [allUsers, currentUser]);

  const allFriendRequests = React.useMemo(() => {
    const byId = new Map<string, FriendRequest>();
    incomingRequests.forEach((r) => byId.set(r.id, r));
    outgoingRequests.forEach((r) => byId.set(r.id, r));
    return Array.from(byId.values());
  }, [incomingRequests, outgoingRequests]);

  const pendingIncomingCount = incomingRequests.filter((r) => r.status === 'pending').length;

  // Toggle dark class on <html>
  React.useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Auth listener
  React.useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setAuthReady(true);
        return;
      }
      try {
        const profile = await ensureUserProfile(fbUser);
        setCurrentUser(profile);
      } catch (err) {
        console.error(err);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  // Core Firestore listeners when signed in
  React.useEffect(() => {
    if (!currentUser?.uid) return;
    const uid = currentUser.uid;

    const unsubSelf = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) setCurrentUser(snap.data() as UserProfile);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const unsubPrivate = onSnapshot(
      doc(db, 'users', uid, 'private', 'info'),
      (snap) => {
        if (snap.exists()) setPrivateInfo(snap.data() as UserPrivateInfo);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}/private/info`)
    );

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), limit(100)),
      (snap) => {
        setAllUsers(snap.docs.map((d) => d.data() as UserProfile));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const unsubJoined = onSnapshot(
      collection(db, 'users', uid, 'joinedServers'),
      (snap) => {
        setJoinedServers(snap.docs.map((d) => d.data() as JoinedServer));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/joinedServers`)
    );

    const unsubPublicServers = onSnapshot(
      query(collection(db, 'servers'), where('isPublic', '==', true), limit(50)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Server);
        setPublicServers(list);
        setServerDetailsMap((prev) => {
          const next = new Map(prev);
          list.forEach((s) => next.set(s.id, s));
          return next;
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'servers')
    );

    const unsubIncoming = onSnapshot(
      query(collection(db, 'friendRequests'), where('toUid', '==', uid)),
      (snap) => {
        setIncomingRequests(snap.docs.map((d) => d.data() as FriendRequest));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests')
    );

    const unsubOutgoing = onSnapshot(
      query(collection(db, 'friendRequests'), where('fromUid', '==', uid)),
      (snap) => {
        setOutgoingRequests(snap.docs.map((d) => d.data() as FriendRequest));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests')
    );

    const unsubDms = onSnapshot(
      query(collection(db, 'dmThreads'), where('participants', 'array-contains', uid)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as DmThread);
        list.sort(
          (a, b) => (b.lastMessageAt?.toMillis?.() ?? 0) - (a.lastMessageAt?.toMillis?.() ?? 0)
        );
        setDmThreads(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'dmThreads')
    );

    return () => {
      unsubSelf();
      unsubPrivate();
      unsubUsers();
      unsubJoined();
      unsubPublicServers();
      unsubIncoming();
      unsubOutgoing();
      unsubDms();
    };
  }, [currentUser?.uid]);

  // Active server listener (channels, members, voiceStates, server doc)
  React.useEffect(() => {
    if (!currentUser?.uid || !activeServerId) {
      setChannels([]);
      setMembers([]);
      setVoiceStates([]);
      return;
    }

    const unsubSrv = onSnapshot(
      doc(db, 'servers', activeServerId),
      (snap) => {
        if (snap.exists()) {
          const s = snap.data() as Server;
          setServerDetailsMap((prev) => new Map(prev).set(s.id, s));
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `servers/${activeServerId}`)
    );

    const unsubChannels = onSnapshot(
      query(collection(db, 'servers', activeServerId, 'channels'), orderBy('order', 'asc')),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Channel);
        setChannels(list);
        if (list.length > 0 && (!activeChannelId || !list.some((c) => c.id === activeChannelId))) {
          const firstText = list.find((c) => c.type !== 'voice') ?? list[0];
          setActiveChannelId(firstText.id);
        }
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `servers/${activeServerId}/channels`)
    );

    const unsubMembers = onSnapshot(
      collection(db, 'servers', activeServerId, 'members'),
      (snap) => {
        setMembers(snap.docs.map((d) => d.data() as ServerMember));
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `servers/${activeServerId}/members`)
    );

    const unsubVoice = onSnapshot(
      collection(db, 'servers', activeServerId, 'voiceStates'),
      (snap) => {
        setVoiceStates(snap.docs.map((d) => d.data() as VoiceState));
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `servers/${activeServerId}/voiceStates`)
    );

    return () => {
      unsubSrv();
      unsubChannels();
      unsubMembers();
      unsubVoice();
    };
  }, [currentUser?.uid, activeServerId]);

  // Active messages listener (Server Channel or DM Thread)
  React.useEffect(() => {
    if (!currentUser?.uid) return;

    let colPath: string | null = null;
    if (navMode === 'server' && activeServerId && activeChannelId) {
      const ch = channels.find((c) => c.id === activeChannelId);
      if (ch && ch.type !== 'voice') {
        colPath = `servers/${activeServerId}/channels/${activeChannelId}/messages`;
      }
    } else if (navMode === 'dm' && activeDmId) {
      colPath = `dmThreads/${activeDmId}/messages`;
    }

    if (!colPath) {
      setMessages([]);
      return;
    }

    const q = query(collection(db, colPath), orderBy('createdAt', 'asc'), limit(150));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(snap.docs.map((d) => d.data() as ChatMessage));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, colPath)
    );

    return () => unsub();
  }, [currentUser?.uid, navMode, activeServerId, activeChannelId, activeDmId, channels]);

  // Live microphone speaking analyzer when connected to voice
  React.useEffect(() => {
    if (!activeVoice || !currentUser || muted || deafened) {
      setLocalSpeaking(false);
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let audioCtx: AudioContext | null = null;
    let rafId = 0;
    let lastSyncedSpeaking = false;

    const startMic = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) return;
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          if (cancelled) return;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length;
          const speaking = avg > 14;
          setLocalSpeaking(speaking);

          if (speaking !== lastSyncedSpeaking) {
            lastSyncedSpeaking = speaking;
            void setVoiceState(activeVoice.serverId, activeVoice.channel.id, currentUser, {
              muted,
              deafened,
              speaking,
              videoOn,
            });
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        // Microphone permission denied or unavailable; voice presence still works cleanly
      }
    };

    void startMic();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((t) => t.stop());
      if (audioCtx && audioCtx.state !== 'closed') {
        void audioCtx.close();
      }
    };
  }, [activeVoice?.serverId, activeVoice?.channel.id, currentUser?.uid, muted, deafened, videoOn]);

  // Clean up local video stream on unmount or disconnect
  React.useEffect(() => {
    if (!videoOn || !activeVoice) {
      localVideoStream?.getTracks().forEach((t) => t.stop());
      if (localVideoStream) setLocalVideoStream(null);
    }
  }, [videoOn, activeVoice]);

  const handleJoinVoice = async (serverId: string, serverName: string, channel: Channel) => {
    if (!currentUser) return;
    if (activeVoice && activeVoice.serverId !== serverId) {
      await clearVoiceState(activeVoice.serverId, currentUser.uid);
    }
    setActiveVoice({ serverId, serverName, channel });
    setNavMode('server');
    setActiveServerId(serverId);
    setActiveChannelId(channel.id);
    hiscordSounds.joinVoice(soundEnabled);
    await setVoiceState(serverId, channel.id, currentUser, {
      muted,
      deafened,
      speaking: false,
      videoOn,
    });
  };

  const handleDisconnectVoice = async () => {
    if (!activeVoice || !currentUser) return;
    const srvId = activeVoice.serverId;
    setActiveVoice(null);
    setVideoOn(false);
    setLocalSpeaking(false);
    hiscordSounds.leaveVoice(soundEnabled);
    await clearVoiceState(srvId, currentUser.uid);
  };

  const handleToggleMute = async () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (nextMuted) hiscordSounds.mute(soundEnabled);
    else hiscordSounds.unmute(soundEnabled);
    if (activeVoice && currentUser) {
      await setVoiceState(activeVoice.serverId, activeVoice.channel.id, currentUser, {
        muted: nextMuted,
        deafened,
        speaking: false,
        videoOn,
      });
    }
  };

  const handleToggleDeafen = async () => {
    const nextDeafened = !deafened;
    const nextMuted = nextDeafened ? true : muted;
    setDeafened(nextDeafened);
    setMuted(nextMuted);
    if (nextDeafened) hiscordSounds.deafen(soundEnabled);
    else hiscordSounds.undeafen(soundEnabled);
    if (activeVoice && currentUser) {
      await setVoiceState(activeVoice.serverId, activeVoice.channel.id, currentUser, {
        muted: nextMuted,
        deafened: nextDeafened,
        speaking: false,
        videoOn,
      });
    }
  };

  const handleToggleVideo = async () => {
    if (!activeVoice || !currentUser) return;
    if (!videoOn) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        setLocalVideoStream(stream);
        setVideoOn(true);
        await setVoiceState(activeVoice.serverId, activeVoice.channel.id, currentUser, {
          muted,
          deafened,
          speaking: localSpeaking,
          videoOn: true,
        });
      } catch {
        // camera permission denied
      }
    } else {
      localVideoStream?.getTracks().forEach((t) => t.stop());
      setLocalVideoStream(null);
      setVideoOn(false);
      await setVoiceState(activeVoice.serverId, activeVoice.channel.id, currentUser, {
        muted,
        deafened,
        speaking: localSpeaking,
        videoOn: false,
      });
    }
  };

  const handleOpenDmWithUser = async (target: UserProfile) => {
    if (!currentUser) return;
    const threadId = await openOrCreateDmThread(currentUser.uid, target.uid);
    setActiveDmId(threadId);
    setNavMode('dm');
    setMobileDrawerOpen(false);
  };

  const handleInspect = (
    item:
      | UserProfile
      | {
          uid: string;
          displayName: string;
          avatarUrl: string;
          nameplate: string;
          dpFilter: string;
          decoration: string;
        }
  ) => {
    const full = userMap.get(item.uid);
    if (full) {
      setInspectedProfile(full);
      return;
    }
    if ('username' in item) {
      setInspectedProfile(item);
    }
  };

  if (!authReady) {
    return (
      <div className="h-screen w-screen bg-[#1e1f22] flex items-center justify-center text-[#b5bac1] text-sm font-display">
        Starting Hiscord...
      </div>
    );
  }

  if (!currentUser) {
    return <AuthLanding />;
  }

  const activeServer = activeServerId ? serverDetailsMap.get(activeServerId) ?? null : null;
  const activeChannel = channels.find((c) => c.id === activeChannelId) ?? null;
  const activeDmThread = dmThreads.find((d) => d.id === activeDmId) ?? null;
  const activeDmPeerUid = activeDmThread?.participants.find((id) => id !== currentUser.uid) ?? null;
  const activeDmPeer = activeDmPeerUid ? userMap.get(activeDmPeerUid) ?? null : null;
  const isServerOwner = Boolean(activeServer && activeServer.ownerId === currentUser.uid);

  const groupedChannels = channels.reduce<Record<string, Channel[]>>((acc, ch) => {
    const cat = ch.category || 'CHANNELS';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(ch);
    return acc;
  }, {});

  const serverMemberProfiles = members
    .map((m) => ({ member: m, profile: userMap.get(m.uid) }))
    .filter((item): item is { member: ServerMember; profile: UserProfile } => Boolean(item.profile));
  const onlineMembers = serverMemberProfiles.filter((m) => m.profile.status !== 'offline');
  const offlineMembers = serverMemberProfiles.filter((m) => m.profile.status === 'offline');

  const joinedServerIds = new Set(joinedServers.map((s) => s.serverId));

  const activeMessageTarget =
    navMode === 'dm' && activeDmId
      ? ({ kind: 'dm', threadId: activeDmId } as const)
      : navMode === 'server' && activeServerId && activeChannelId
        ? ({ kind: 'channel', serverId: activeServerId, channelId: activeChannelId } as const)
        : null;

  return (
    <div className="h-screen w-screen flex bg-[#1e1f22] text-[#f2f3f5] overflow-hidden select-none">
      {/* Mobile Header Bar */}
      <button
        type="button"
        onClick={() => setMobileDrawerOpen((v) => !v)}
        aria-label="Toggle navigation"
        className="md:hidden fixed top-2.5 left-2.5 z-40 w-8 h-8 rounded-lg bg-[#1e1f22]/90 border border-white/10 flex items-center justify-center text-white"
      >
        {mobileDrawerOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
      </button>

      {/* Left Navigation Container (Server Rail + Channel/DM Sidebar) */}
      <div
        className={`${
          mobileDrawerOpen ? 'fixed inset-y-0 left-0 z-30 flex' : 'hidden md:flex'
        } shrink-0 h-full`}
      >
        {/* 1. Server Rail (72px) */}
        <nav
          aria-label="Servers"
          className="w-[72px] bg-[#1e1f22] py-3 flex flex-col items-center gap-2 overflow-y-auto hc-scroll-hidden border-r border-white/5"
        >
          {/* Home / DMs Button */}
          <div className="relative group flex items-center justify-center w-full">
            <span
              className={`absolute left-0 w-1 rounded-r-full bg-white transition-all duration-150 ${
                navMode === 'friends' || navMode === 'dm'
                  ? 'h-9'
                  : 'h-0 group-hover:h-5'
              }`}
            />
            <button
              type="button"
              onClick={() => {
                setNavMode('friends');
                setActiveServerId(null);
              }}
              title="Direct Messages & Friends"
              className={`w-12 h-12 flex items-center justify-center transition-all duration-150 cursor-pointer ${
                navMode === 'friends' || navMode === 'dm'
                  ? 'rounded-2xl bg-[#5865f2] text-white'
                  : 'rounded-[24px] hover:rounded-2xl bg-[#313338] hover:bg-[#5865f2] text-[#dbdee1] hover:text-white'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
                <path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.01.06.02.09.01 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z" />
              </svg>
            </button>
            {pendingIncomingCount > 0 && (
              <span className="absolute -bottom-0.5 right-2.5 min-w-4 h-4 px-1 rounded-full bg-[#f23f43] text-[10px] font-bold text-white flex items-center justify-center border-2 border-[#1e1f22]">
                {pendingIncomingCount}
              </span>
            )}
          </div>

          <div className="w-8 h-[2px] rounded-full bg-white/10 my-1" />

          {/* Joined Servers */}
          {joinedServers.map((srv) => {
            const active = navMode === 'server' && activeServerId === srv.serverId;
            return (
              <div key={srv.serverId} className="relative group flex items-center justify-center w-full">
                <span
                  className={`absolute left-0 w-1 rounded-r-full bg-white transition-all duration-150 ${
                    active ? 'h-9' : 'h-0 group-hover:h-5'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => {
                    setNavMode('server');
                    setActiveServerId(srv.serverId);
                    setMobileDrawerOpen(false);
                  }}
                  title={srv.serverName}
                  className={`w-12 h-12 overflow-hidden flex items-center justify-center transition-all duration-150 cursor-pointer ${
                    active
                      ? 'rounded-2xl ring-2 ring-[#5865f2]'
                      : 'rounded-[24px] hover:rounded-2xl bg-[#313338]'
                  }`}
                >
                  {srv.iconUrl ? (
                    <img
                      src={srv.iconUrl}
                      alt={srv.serverName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display font-bold text-sm text-white">
                      {srv.serverName.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </button>
              </div>
            );
          })}

          {/* Create / Join Server */}
          <button
            type="button"
            onClick={() => setServerModalOpen(true)}
            title="Create or Join Server"
            className="w-12 h-12 rounded-[24px] hover:rounded-2xl bg-[#313338] hover:bg-[#23a55a] text-[#23a55a] hover:text-white flex items-center justify-center transition-all duration-150 cursor-pointer"
          >
            <Plus className="w-6 h-6" />
          </button>

          {/* Discover Public Servers */}
          <button
            type="button"
            onClick={() => {
              setNavMode('discover');
              setActiveServerId(null);
              setMobileDrawerOpen(false);
            }}
            title="Discover Servers"
            className={`w-12 h-12 flex items-center justify-center transition-all duration-150 cursor-pointer ${
              navMode === 'discover'
                ? 'rounded-2xl bg-[#23a55a] text-white'
                : 'rounded-[24px] hover:rounded-2xl bg-[#313338] hover:bg-[#23a55a] text-[#23a55a] hover:text-white'
            }`}
          >
            <Compass className="w-5 h-5" />
          </button>
        </nav>

        {/* 2. Channel / DM Sidebar (240px) */}
        <aside className="w-60 bg-[#2b2d31] flex flex-col min-h-0 border-r border-white/5">
          {/* Sidebar Header */}
          {navMode === 'server' && activeServer ? (
            <div className="h-12 px-4 border-b border-white/5 flex items-center justify-between gap-2 shrink-0">
              <span className="font-display font-bold text-sm text-white truncate">
                {activeServer.name}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setInviteModalOpen(true)}
                  title="Invite people"
                  className="p-1 rounded hover:bg-white/10 text-[#b5bac1] hover:text-white cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
                {isServerOwner && (
                  <button
                    type="button"
                    onClick={() => setChannelModalOpen(true)}
                    title="Create channel"
                    className="p-1 rounded hover:bg-white/10 text-[#b5bac1] hover:text-white cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="h-12 px-3 border-b border-white/5 flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setNavMode('friends')}
                className="w-full bg-[#1e1f22] hover:bg-[#191a1d] text-left px-3 py-1.5 rounded-md text-xs text-[#949ba4] transition-colors cursor-pointer"
              >
                Find or start a conversation
              </button>
            </div>
          )}

          {/* Sidebar Scroll Area */}
          <div className="flex-1 overflow-y-auto px-2 py-3 hc-scroll space-y-4">
            {navMode === 'server' && activeServer ? (
              Object.entries(groupedChannels).map(([category, chList]) => (
                <div key={category} className="space-y-0.5">
                  <div className="px-2 pb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#949ba4]">
                    <span>{category}</span>
                    {isServerOwner && (
                      <button
                        type="button"
                        onClick={() => setChannelModalOpen(true)}
                        className="hover:text-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {chList.map((ch) => {
                    const isSelected = activeChannelId === ch.id;
                    const chVoiceUsers = voiceStates.filter((v) => v.channelId === ch.id);
                    return (
                      <div key={ch.id}>
                        <button
                          type="button"
                          onClick={() => {
                            if (ch.type === 'voice') {
                              void handleJoinVoice(activeServer.id, activeServer.name, ch);
                            } else {
                              setActiveChannelId(ch.id);
                              setMobileDrawerOpen(false);
                            }
                          }}
                          className={`w-full px-2 py-1.5 rounded-md flex items-center justify-between gap-2 text-sm transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#404249] text-white font-medium'
                              : 'text-[#949ba4] hover:bg-[#35373c] hover:text-[#dbdee1]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {ch.type === 'voice' ? (
                              <Volume2 className="w-4 h-4 shrink-0 text-[#80848e]" />
                            ) : ch.type === 'announcement' ? (
                              <Megaphone className="w-4 h-4 shrink-0 text-[#80848e]" />
                            ) : (
                              <Hash className="w-4 h-4 shrink-0 text-[#80848e]" />
                            )}
                            <span className="truncate">{ch.name}</span>
                          </div>
                        </button>

                        {/* Voice Participants Sub-List */}
                        {ch.type === 'voice' && chVoiceUsers.length > 0 && (
                          <div className="pl-6 pr-1 py-1 space-y-1">
                            {chVoiceUsers.map((vu) => {
                              const liveProf = userMap.get(vu.uid);
                              const isSelfSpeaking =
                                vu.uid === currentUser.uid ? localSpeaking && !muted : vu.speaking;
                              return (
                                <div
                                  key={vu.uid}
                                  className="flex items-center justify-between gap-2 px-1.5 py-1 rounded hover:bg-white/5"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <AvatarWithEffects
                                      src={liveProf?.avatarUrl ?? vu.avatarUrl}
                                      name={liveProf?.displayName ?? vu.displayName}
                                      dpFilter={liveProf?.dpFilter ?? vu.dpFilter}
                                      decoration={liveProf?.avatarDecoration ?? vu.avatarDecoration}
                                      speaking={isSelfSpeaking}
                                      size="xs"
                                    />
                                    <span className="text-xs text-[#dbdee1] truncate">
                                      {liveProf?.displayName ?? vu.displayName}
                                    </span>
                                  </div>
                                  {vu.muted && <MicOff className="w-3 h-3 text-[#f23f43] shrink-0" />}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))
            ) : (
              <div className="space-y-4">
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setNavMode('friends');
                      setMobileDrawerOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-lg flex items-center justify-between text-sm font-medium transition-colors cursor-pointer ${
                      navMode === 'friends'
                        ? 'bg-[#404249] text-white'
                        : 'text-[#949ba4] hover:bg-[#35373c] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Users className="w-4 h-4" />
                      Friends
                    </span>
                    {pendingIncomingCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#f23f43] text-[10px] font-bold text-white">
                        {pendingIncomingCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setCosmeticsOpen(true)}
                    className="w-full px-2.5 py-2 rounded-lg flex items-center justify-between text-sm font-medium text-[#f472b6] hover:bg-[#35373c] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4" />
                      Cosmetics Studio
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#23a55a]">
                      Free
                    </span>
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-[#949ba4]">
                    Direct Messages
                  </div>

                  {dmThreads.length === 0 ? (
                    <div className="px-2 py-3 text-xs text-[#80848e]">
                      No DMs yet. Add a friend to start chatting!
                    </div>
                  ) : (
                    dmThreads.map((thread) => {
                      const peerUid = thread.participants.find((id) => id !== currentUser.uid);
                      const peer = peerUid ? userMap.get(peerUid) : null;
                      if (!peer) return null;
                      const active = navMode === 'dm' && activeDmId === thread.id;
                      return (
                        <NameplateRow
                          key={thread.id}
                          nameplate={peer.nameplate}
                          active={active}
                          onClick={() => {
                            setActiveDmId(thread.id);
                            setNavMode('dm');
                            setMobileDrawerOpen(false);
                          }}
                          className="px-2 py-1.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <AvatarWithEffects
                              src={peer.avatarUrl}
                              name={peer.displayName}
                              dpFilter={peer.dpFilter}
                              decoration={peer.avatarDecoration}
                              status={peer.status}
                              showStatus
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-white truncate">
                                {peer.displayName}
                              </div>
                              <div className="text-[11px] text-[#b5bac1] truncate">
                                {thread.lastMessageText || peer.customStatus || peer.status}
                              </div>
                            </div>
                          </div>
                        </NameplateRow>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Mini Voice Connected Bar */}
          {activeVoice && (
            <div className="px-3 py-2 bg-[#232428] border-t border-white/5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setNavMode('server');
                  setActiveServerId(activeVoice.serverId);
                  setActiveChannelId(activeVoice.channel.id);
                }}
                className="min-w-0 text-left cursor-pointer"
              >
                <div className="text-xs font-bold text-[#23a55a]">Voice Connected</div>
                <div className="text-[11px] text-[#b5bac1] truncate">
                  {activeVoice.channel.name} / {activeVoice.serverName}
                </div>
              </button>
              <button
                type="button"
                onClick={() => void handleDisconnectVoice()}
                title="Disconnect"
                className="p-1.5 rounded-md hover:bg-white/10 text-[#b5bac1] hover:text-[#f23f43] cursor-pointer"
              >
                <PhoneOff className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Bottom User Control Dock */}
          <div className="bg-[#232428] border-t border-white/5 px-2 py-2 flex items-center justify-between gap-1 relative shrink-0">
            <button
              type="button"
              onClick={() => setStatusMenuOpen((v) => !v)}
              className="flex items-center gap-2 min-w-0 px-1.5 py-1 rounded-lg hover:bg-white/5 text-left flex-1 cursor-pointer"
            >
              <AvatarWithEffects
                src={currentUser.avatarUrl}
                name={currentUser.displayName}
                dpFilter={currentUser.dpFilter}
                decoration={currentUser.avatarDecoration}
                status={currentUser.status}
                showStatus
                speaking={localSpeaking && !muted}
                size="sm"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {currentUser.displayName}
                </div>
                <div className="text-[10px] text-[#b5bac1] truncate">
                  {currentUser.customStatus || currentUser.status}
                </div>
              </div>
            </button>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => void handleToggleMute()}
                title={muted ? 'Unmute' : 'Mute'}
                className={`p-1.5 rounded-md hover:bg-white/10 cursor-pointer ${
                  muted ? 'text-[#f23f43]' : 'text-[#b5bac1] hover:text-white'
                }`}
              >
                {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => void handleToggleDeafen()}
                title={deafened ? 'Undeafen' : 'Deafen'}
                className={`p-1.5 rounded-md hover:bg-white/10 cursor-pointer ${
                  deafened ? 'text-[#f23f43]' : 'text-[#b5bac1] hover:text-white'
                }`}
              >
                {deafened ? <HeadphoneOff className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setCosmeticsOpen(true)}
                title="Cosmetics & DP Filters"
                className="p-1.5 rounded-md hover:bg-white/10 text-[#f472b6] hover:text-white cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                title="User Settings"
                className="p-1.5 rounded-md hover:bg-white/10 text-[#b5bac1] hover:text-white cursor-pointer"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>

            {/* Status Switcher Popover */}
            {statusMenuOpen && (
              <div className="absolute bottom-14 left-2 right-2 bg-[#111214] border border-white/10 rounded-xl p-2 shadow-2xl z-40 space-y-1">
                {(
                  [
                    { id: 'online', label: 'Online', color: 'bg-[#23a55a]' },
                    { id: 'idle', label: 'Idle', color: 'bg-[#f0b232]' },
                    { id: 'dnd', label: 'Do Not Disturb', color: 'bg-[#f23f43]' },
                    { id: 'offline', label: 'Invisible', color: 'bg-[#80848e]' },
                  ] as { id: PresenceStatus; label: string; color: string }[]
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      void updatePresence(currentUser.uid, st.id);
                      setStatusMenuOpen(false);
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2.5 cursor-pointer ${
                      currentUser.status === st.id
                        ? 'bg-[#5865f2] text-white font-semibold'
                        : 'text-[#dbdee1] hover:bg-white/5'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${st.color}`} />
                    {st.label}
                  </button>
                ))}
                <div className="border-t border-white/10 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStatusMenuOpen(false);
                      setInspectedProfile(currentUser);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg text-xs text-left text-[#dbdee1] hover:bg-white/5 cursor-pointer"
                  >
                    View My Profile Card
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* 3. Main Viewport */}
      <main className="flex-1 flex min-w-0 min-h-0">
        {navMode === 'friends' && (
          <FriendsView
            currentUser={currentUser}
            allUsers={allUsers}
            friendRequests={allFriendRequests}
            onSendRequestByQuery={(q) => sendFriendRequestByQuery(currentUser, q)}
            onSendRequestToUser={(target) => sendFriendRequestToUser(currentUser, target)}
            onRespondRequest={(req, status) => {
              const peer = userMap.get(req.fromUid);
              return respondFriendRequest(req.id, status, currentUser, peer);
            }}
            onRemoveFriend={(id) => removeFriendEdge(id)}
            onOpenDm={(target) => void handleOpenDmWithUser(target)}
            onInspectProfile={(p) => setInspectedProfile(p)}
          />
        )}

        {navMode === 'discover' && (
          <DiscoverServersView
            publicServers={publicServers}
            joinedIds={joinedServerIds}
            onJoinServer={async (srv) => {
              await joinServerRecord(currentUser, srv);
              setNavMode('server');
              setActiveServerId(srv.id);
            }}
            onOpenServer={(serverId) => {
              setNavMode('server');
              setActiveServerId(serverId);
            }}
          />
        )}

        {navMode === 'dm' && activeDmPeer && activeMessageTarget && (
          <ChatArea
            mode="dm"
            title={activeDmPeer.displayName}
            subtitle={`${activeDmPeer.username}#${activeDmPeer.tag}`}
            messages={messages}
            currentUser={currentUser}
            userMap={userMap}
            onSendMessage={async (content, reply) => {
              hiscordSounds.messagePop(soundEnabled);
              await sendMessage(activeMessageTarget, currentUser, content, reply);
            }}
            onEditMessage={(id, content) => editMessage(activeMessageTarget, id, content)}
            onDeleteMessage={(id) => deleteMessage(activeMessageTarget, id)}
            onToggleReaction={(msg, em) => toggleReaction(activeMessageTarget, msg, em, currentUser.uid)}
            onInspectProfile={handleInspect}
          />
        )}

        {navMode === 'server' && activeServer && activeChannel && (
          <>
            {activeChannel.type === 'voice' ? (
              <VoiceRoomStage
                channel={activeChannel}
                participants={voiceStates.filter((v) => v.channelId === activeChannel.id)}
                currentUser={currentUser}
                muted={muted}
                deafened={deafened}
                videoOn={videoOn}
                localSpeaking={localSpeaking}
                soundEnabled={soundEnabled}
                localVideoStream={localVideoStream}
                onToggleMute={() => void handleToggleMute()}
                onToggleDeafen={() => void handleToggleDeafen()}
                onToggleVideo={() => void handleToggleVideo()}
                onDisconnect={() => void handleDisconnectVoice()}
              />
            ) : (
              activeMessageTarget && (
                <ChatArea
                  mode="channel"
                  title={activeChannel.name}
                  subtitle={activeChannel.topic}
                  channelType={activeChannel.type}
                  messages={messages}
                  currentUser={currentUser}
                  userMap={userMap}
                  isServerOwner={isServerOwner}
                  showMemberList={showMemberList}
                  onToggleMemberList={() => setShowMemberList((v) => !v)}
                  onInviteClick={() => setInviteModalOpen(true)}
                  onSendMessage={async (content, reply) => {
                    hiscordSounds.messagePop(soundEnabled);
                    await sendMessage(activeMessageTarget, currentUser, content, reply);
                  }}
                  onEditMessage={(id, content) => editMessage(activeMessageTarget, id, content)}
                  onDeleteMessage={(id) => deleteMessage(activeMessageTarget, id)}
                  onToggleReaction={(msg, em) =>
                    toggleReaction(activeMessageTarget, msg, em, currentUser.uid)
                  }
                  onTogglePin={(msg) =>
                    togglePinMessage(activeServer.id, activeChannel.id, msg.id, !msg.pinned)
                  }
                  onInspectProfile={handleInspect}
                />
              )
            )}

            {/* 4. Right Member List (240px) */}
            {showMemberList && activeChannel.type !== 'voice' && (
              <aside className="hidden lg:flex w-60 bg-[#2b2d31] border-l border-white/5 flex-col min-h-0 shrink-0">
                <div className="flex-1 overflow-y-auto px-2.5 py-4 hc-scroll space-y-5">
                  <div className="space-y-1.5">
                    <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-[#949ba4]">
                      Online — {onlineMembers.length}
                    </div>
                    {onlineMembers.map(({ member, profile }) => (
                      <NameplateRow
                        key={profile.uid}
                        nameplate={profile.nameplate}
                        onClick={() => setInspectedProfile(profile)}
                        className="px-2 py-1.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <AvatarWithEffects
                            src={profile.avatarUrl}
                            name={profile.displayName}
                            dpFilter={profile.dpFilter}
                            decoration={profile.avatarDecoration}
                            status={profile.status}
                            showStatus
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-white truncate">
                                {member.nickname || profile.displayName}
                              </span>
                              {member.role === 'owner' && (
                                <span className="text-[9px] font-bold text-[#fbbf24]">OWNER</span>
                              )}
                            </div>
                            {profile.customStatus && (
                              <div className="text-[11px] text-[#b5bac1] truncate">
                                {profile.customStatus}
                              </div>
                            )}
                          </div>
                        </div>
                      </NameplateRow>
                    ))}
                  </div>

                  {offlineMembers.length > 0 && (
                    <div className="space-y-1.5 opacity-60">
                      <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-[#949ba4]">
                        Offline — {offlineMembers.length}
                      </div>
                      {offlineMembers.map(({ member, profile }) => (
                        <NameplateRow
                          key={profile.uid}
                          nameplate={profile.nameplate}
                          onClick={() => setInspectedProfile(profile)}
                          className="px-2 py-1.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <AvatarWithEffects
                              src={profile.avatarUrl}
                              name={profile.displayName}
                              dpFilter={profile.dpFilter}
                              decoration={profile.avatarDecoration}
                              status="offline"
                              showStatus
                              size="sm"
                            />
                            <span className="text-xs font-semibold text-[#b5bac1] truncate">
                              {member.nickname || profile.displayName}
                            </span>
                          </div>
                        </NameplateRow>
                      ))}
                    </div>
                  )}
                </div>
              </aside>
            )}
          </>
        )}
      </main>

      {/* Modals */}
      {cosmeticsOpen && (
        <CosmeticsStudioModal
          profile={currentUser}
          onClose={() => setCosmeticsOpen(false)}
          onSave={(updates) => updateUserCosmetics(currentUser.uid, updates)}
        />
      )}

      {inspectedProfile && (
        <UserProfileModal
          profile={inspectedProfile}
          currentUserUid={currentUser.uid}
          isFriend={allFriendRequests.some(
            (r) =>
              r.status === 'accepted' &&
              ((r.fromUid === currentUser.uid && r.toUid === inspectedProfile.uid) ||
                (r.toUid === currentUser.uid && r.fromUid === inspectedProfile.uid))
          )}
          isPending={allFriendRequests.some(
            (r) =>
              r.status === 'pending' &&
              ((r.fromUid === currentUser.uid && r.toUid === inspectedProfile.uid) ||
                (r.toUid === currentUser.uid && r.fromUid === inspectedProfile.uid))
          )}
          onClose={() => setInspectedProfile(null)}
          onStartDm={(p) => void handleOpenDmWithUser(p)}
          onAddFriend={(p) => void sendFriendRequestToUser(currentUser, p)}
          onOpenCosmetics={() => setCosmeticsOpen(true)}
        />
      )}

      {serverModalOpen && (
        <CreateOrJoinServerModal
          onClose={() => setServerModalOpen(false)}
          onCreate={async (name, desc, isPublic) => {
            const created = await createServer(currentUser, name, desc, isPublic);
            setNavMode('server');
            setActiveServerId(created.id);
          }}
          onJoinByInvite={async (code) => {
            const joined = await joinServerByInviteCode(currentUser, code);
            setNavMode('server');
            setActiveServerId(joined.id);
          }}
        />
      )}

      {channelModalOpen && activeServer && (
        <CreateChannelModal
          serverName={activeServer.name}
          onClose={() => setChannelModalOpen(false)}
          onCreate={(name, type, topic) =>
            createChannel(
              activeServer.id,
              name,
              type,
              type === 'voice' ? 'VOICE CHANNELS' : 'TEXT CHANNELS',
              topic,
              channels.length
            )
          }
        />
      )}

      {inviteModalOpen && activeServer && (
        <InviteModal server={activeServer} onClose={() => setInviteModalOpen(false)} />
      )}

      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#2b2d31] border border-white/10 rounded-2xl overflow-hidden shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold font-display text-white">Hiscord Settings</h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="text-[#b5bac1] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between bg-[#1e1f22] px-4 py-3 rounded-xl">
                <div>
                  <div className="text-xs font-semibold text-white">UI Sound Effects</div>
                  <div className="text-[11px] text-[#80848e]">
                    Voice chimes, mute clicks, and message pops
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) =>
                    void updateUserPrivateSettings(currentUser.uid, {
                      soundEnabled: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-[#5865f2] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between bg-[#1e1f22] px-4 py-3 rounded-xl">
                <div>
                  <div className="text-xs font-semibold text-white">Appearance Theme</div>
                  <div className="text-[11px] text-[#80848e]">
                    Switch between Obsidian Dark and Crisp Light
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  className="px-3 py-1.5 rounded-lg bg-[#2b2d31] text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  {darkMode ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                  {darkMode ? 'Dark' : 'Light'}
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setCosmeticsOpen(true);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold cursor-pointer"
              >
                Open Cosmetics Studio
              </button>

              <button
                type="button"
                onClick={async () => {
                  if (activeVoice) {
                    await clearVoiceState(activeVoice.serverId, currentUser.uid);
                  }
                  await updatePresence(currentUser.uid, 'offline');
                  await signOut(auth);
                  setSettingsOpen(false);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#f23f43]/15 hover:bg-[#f23f43] text-[#ffb4b5] hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
