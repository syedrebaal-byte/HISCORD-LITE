import React from 'react';
import {
  Check,
  Copy,
  MessageSquare,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { FriendRequest, UserProfile } from '../types/hiscord';
import { AvatarWithEffects } from './AvatarWithEffects';
import { NameplateRow } from './NameplateRow';

interface FriendsViewProps {
  currentUser: UserProfile;
  allUsers: UserProfile[];
  friendRequests: FriendRequest[];
  onSendRequestByQuery: (query: string) => Promise<{ targetName: string }>;
  onSendRequestToUser: (target: UserProfile) => Promise<{ targetName: string }>;
  onRespondRequest: (req: FriendRequest, status: 'accepted' | 'declined') => Promise<void>;
  onRemoveFriend: (requestId: string) => Promise<void>;
  onOpenDm: (target: UserProfile) => void;
  onInspectProfile: (profile: UserProfile) => void;
}

type FriendsTab = 'online' | 'all' | 'pending' | 'add';

export const FriendsView: React.FC<FriendsViewProps> = ({
  currentUser,
  allUsers,
  friendRequests,
  onSendRequestByQuery,
  onSendRequestToUser,
  onRespondRequest,
  onRemoveFriend,
  onOpenDm,
  onInspectProfile,
}) => {
  const [tab, setTab] = React.useState<FriendsTab>('online');
  const [search, setSearch] = React.useState('');
  const [addInput, setAddInput] = React.useState('');
  const [feedback, setFeedback] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [copiedHandle, setCopiedHandle] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const userMap = React.useMemo(() => {
    const map = new Map<string, UserProfile>();
    allUsers.forEach((u) => map.set(u.uid, u));
    return map;
  }, [allUsers]);

  const acceptedEdges = friendRequests.filter((r) => r.status === 'accepted');
  const pendingIncoming = friendRequests.filter(
    (r) => r.status === 'pending' && r.toUid === currentUser.uid
  );
  const pendingOutgoing = friendRequests.filter(
    (r) => r.status === 'pending' && r.fromUid === currentUser.uid
  );

  const friendsList = acceptedEdges
    .map((edge) => {
      const friendUid = edge.fromUid === currentUser.uid ? edge.toUid : edge.fromUid;
      const profile = userMap.get(friendUid);
      return { edge, friendUid, profile };
    })
    .filter((item): item is { edge: FriendRequest; friendUid: string; profile: UserProfile } => Boolean(item.profile));

  const filteredFriends = friendsList.filter(({ profile }) => {
    if (tab === 'online' && profile.status === 'offline') return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      profile.displayName.toLowerCase().includes(q) ||
      profile.username.toLowerCase().includes(q)
    );
  });

  const directoryUsers = allUsers.filter((u) => {
    if (u.uid === currentUser.uid) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return u.displayName.toLowerCase().includes(q) || u.username.toLowerCase().includes(q);
  });

  const getEdgeStatus = (uid: string) => {
    const edge = friendRequests.find(
      (r) =>
        (r.fromUid === currentUser.uid && r.toUid === uid) ||
        (r.toUid === currentUser.uid && r.fromUid === uid)
    );
    return edge ?? null;
  };

  const handleCopyHandle = async () => {
    const handle = `${currentUser.username}#${currentUser.tag}`;
    try {
      await navigator.clipboard.writeText(handle);
      setCopiedHandle(true);
      setTimeout(() => setCopiedHandle(false), 1800);
    } catch {
      setFeedback({ ok: true, text: `Your handle is ${handle}` });
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!addInput.trim()) return;
    try {
      const res = await onSendRequestByQuery(addInput);
      setFeedback({ ok: true, text: `Success! Friend request sent to ${res.targetName}.` });
      setAddInput('');
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Could not send friend request.',
      });
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#313338]">
      {/* Top Bar */}
      <header className="h-12 px-4 border-b border-white/5 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 overflow-x-auto hc-scroll-hidden">
          <div className="flex items-center gap-2 text-white font-semibold text-sm whitespace-nowrap shrink-0">
            <Users className="w-5 h-5 text-[#80848e]" />
            <span>Friends</span>
          </div>

          <span className="h-5 w-px bg-white/10 shrink-0" />

          <div className="flex items-center gap-1">
            {[
              { id: 'online' as const, label: 'Online' },
              { id: 'all' as const, label: `All (${friendsList.length})` },
              {
                id: 'pending' as const,
                label: `Pending${pendingIncoming.length ? ` (${pendingIncoming.length})` : ''}`,
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-white/15 text-white'
                    : 'text-[#b5bac1] hover:text-white hover:bg-white/5'
                }`}
              >
                {item.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setTab('add')}
              className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === 'add'
                  ? 'bg-[#23a55a]/20 text-[#4ade80]'
                  : 'bg-[#23a55a] hover:bg-[#1a8245] text-white'
              }`}
            >
              Add Friend
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyHandle}
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1e1f22] hover:bg-[#232428] text-xs font-mono text-[#b5bac1] hover:text-white border border-white/5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          title="Copy your Hiscord username to share with friends"
        >
          {copiedHandle ? <Check className="w-3.5 h-3.5 text-[#23a55a]" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{currentUser.username}#{currentUser.tag}</span>
        </button>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6 hc-scroll space-y-6">
        {tab === 'add' ? (
          <div className="max-w-3xl space-y-6">
            <div className="space-y-2">
              <h2 className="text-base font-bold font-display text-white">Add Friend</h2>
              <p className="text-xs text-[#b5bac1]">
                You can add friends with their Hiscord username (for example <span className="font-mono text-white">{currentUser.username}#{currentUser.tag}</span>) or pick anyone from the community directory below.
              </p>

              <form onSubmit={handleAddSubmit} className="mt-3 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={addInput}
                  onChange={(e) => setAddInput(e.target.value)}
                  placeholder="Enter a Hiscord username or username#0000"
                  className="flex-1 bg-[#1e1f22] border border-white/10 focus:border-[#5865f2] rounded-xl px-4 py-3 text-sm text-white placeholder:text-[#80848e] focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  Send Friend Request
                </button>
              </form>

              {feedback && (
                <div
                  className={`text-xs px-3.5 py-2.5 rounded-lg border ${
                    feedback.ok
                      ? 'bg-[#23a55a]/15 border-[#23a55a]/40 text-[#4ade80]'
                      : 'bg-[#f23f43]/15 border-[#f23f43]/40 text-[#ffb4b5]'
                  }`}
                >
                  {feedback.text}
                </div>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t border-white/5">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b5bac1]">
                  Hiscord Community Directory ({directoryUsers.length})
                </h3>
                <div className="relative w-56">
                  <Search className="w-3.5 h-3.5 text-[#80848e] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter people..."
                    className="w-full bg-[#1e1f22] border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-[#80848e] focus:outline-none focus:border-[#5865f2]"
                  />
                </div>
              </div>

              {directoryUsers.length === 0 ? (
                <div className="bg-[#2b2d31] rounded-xl p-6 text-center text-xs text-[#b5bac1]">
                  No other accounts signed in yet. Share your app link with friends so they can sign in with Google and appear here!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {directoryUsers.map((person) => {
                    const edge = getEdgeStatus(person.uid);
                    return (
                      <NameplateRow
                        key={person.uid}
                        nameplate={person.nameplate}
                        className="p-3 border border-white/5 bg-[#2b2d31]"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => onInspectProfile(person)}
                            className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                          >
                            <AvatarWithEffects
                              src={person.avatarUrl}
                              name={person.displayName}
                              dpFilter={person.dpFilter}
                              decoration={person.avatarDecoration}
                              status={person.status}
                              showStatus
                              size="md"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-white truncate">
                                {person.displayName}
                              </div>
                              <div className="text-xs font-mono text-[#b5bac1] truncate">
                                {person.username}#{person.tag}
                              </div>
                            </div>
                          </button>

                          {edge?.status === 'accepted' ? (
                            <button
                              type="button"
                              onClick={() => onOpenDm(person)}
                              className="px-3 py-1.5 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                            >
                              Message
                            </button>
                          ) : edge?.status === 'pending' ? (
                            <span className="px-2.5 py-1 rounded-lg bg-white/10 text-[#b5bac1] text-[11px] font-medium shrink-0">
                              Pending
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === person.uid}
                              onClick={async () => {
                                setBusyId(person.uid);
                                setFeedback(null);
                                try {
                                  const res = await onSendRequestToUser(person);
                                  setFeedback({
                                    ok: true,
                                    text: `Friend request sent to ${res.targetName}.`,
                                  });
                                } catch (err) {
                                  setFeedback({
                                    ok: false,
                                    text: err instanceof Error ? err.message : 'Failed to send request.',
                                  });
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#23a55a] hover:bg-[#1a8245] text-white text-xs font-semibold flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              Add
                            </button>
                          )}
                        </div>
                      </NameplateRow>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : tab === 'pending' ? (
          <div className="max-w-3xl space-y-6">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b5bac1]">
                Incoming Requests — {pendingIncoming.length}
              </h3>
              {pendingIncoming.length === 0 ? (
                <div className="text-xs text-[#80848e] bg-[#2b2d31] rounded-xl p-5">
                  No incoming friend requests right now.
                </div>
              ) : (
                <div className="space-y-2">
                  {pendingIncoming.map((req) => {
                    const sender = userMap.get(req.fromUid);
                    return (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-3 bg-[#2b2d31] border border-white/5 rounded-xl px-4 py-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarWithEffects
                            src={sender?.avatarUrl ?? req.fromAvatarUrl}
                            name={sender?.displayName ?? req.fromDisplayName}
                            dpFilter={sender?.dpFilter}
                            decoration={sender?.avatarDecoration}
                            status={sender?.status}
                            showStatus={Boolean(sender)}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate">
                              {sender?.displayName ?? req.fromDisplayName}
                            </div>
                            <div className="text-xs text-[#b5bac1] truncate">
                              Incoming friend request · @{req.fromUsername}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onRespondRequest(req, 'accepted')}
                            aria-label="Accept friend request"
                            className="w-9 h-9 rounded-full bg-[#1e1f22] hover:bg-[#23a55a] text-[#b5bac1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRespondRequest(req, 'declined')}
                            aria-label="Decline friend request"
                            className="w-9 h-9 rounded-full bg-[#1e1f22] hover:bg-[#f23f43] text-[#b5bac1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b5bac1]">
                Sent Requests — {pendingOutgoing.length}
              </h3>
              {pendingOutgoing.length === 0 ? (
                <div className="text-xs text-[#80848e] bg-[#2b2d31] rounded-xl p-5">
                  No outgoing friend requests.
                </div>
              ) : (
                <div className="space-y-2">
                  {pendingOutgoing.map((req) => {
                    const target = userMap.get(req.toUid);
                    return (
                      <div
                        key={req.id}
                        className="flex items-center justify-between gap-3 bg-[#2b2d31] border border-white/5 rounded-xl px-4 py-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarWithEffects
                            src={target?.avatarUrl ?? req.toAvatarUrl}
                            name={target?.displayName ?? req.toDisplayName}
                            dpFilter={target?.dpFilter}
                            decoration={target?.avatarDecoration}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate">
                              {target?.displayName ?? req.toDisplayName}
                            </div>
                            <div className="text-xs text-[#b5bac1]">Outgoing request · @{req.toUsername}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveFriend(req.id)}
                          aria-label="Cancel request"
                          className="w-9 h-9 rounded-full bg-[#1e1f22] hover:bg-[#f23f43] text-[#b5bac1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#80848e] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search friends"
                className="w-full bg-[#1e1f22] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-[#80848e] focus:outline-none focus:border-[#5865f2]"
              />
            </div>

            <div className="text-xs font-semibold uppercase tracking-wider text-[#b5bac1]">
              {tab === 'online' ? 'Online' : 'All Friends'} — {filteredFriends.length}
            </div>

            {filteredFriends.length === 0 ? (
              <div className="bg-[#2b2d31] border border-white/5 rounded-2xl p-8 text-center space-y-3">
                <UserCheck className="w-10 h-10 text-[#80848e] mx-auto" />
                <div className="text-sm font-semibold text-white">
                  {friendsList.length === 0
                    ? 'No friends added yet'
                    : 'No friends match this filter'}
                </div>
                <p className="text-xs text-[#b5bac1]">
                  Head to Add Friend to add people by username or browse the Hiscord Community Directory.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('add')}
                  className="px-4 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Find Friends
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredFriends.map(({ edge, profile }) => (
                  <NameplateRow
                    key={edge.id}
                    nameplate={profile.nameplate}
                    className="px-4 py-2.5 border border-white/5 bg-[#2b2d31]/80"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onInspectProfile(profile)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <AvatarWithEffects
                          src={profile.avatarUrl}
                          name={profile.displayName}
                          dpFilter={profile.dpFilter}
                          decoration={profile.avatarDecoration}
                          status={profile.status}
                          showStatus
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white truncate">
                              {profile.displayName}
                            </span>
                            <span className="text-xs font-mono text-[#80848e]">
                              @{profile.username}
                            </span>
                          </div>
                          <div className="text-xs text-[#b5bac1] truncate">
                            {profile.customStatus || profile.status}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenDm(profile)}
                          aria-label={`Message ${profile.displayName}`}
                          className="w-9 h-9 rounded-full bg-[#1e1f22] hover:bg-[#5865f2] text-[#b5bac1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveFriend(edge.id)}
                          aria-label={`Remove ${profile.displayName}`}
                          className="w-9 h-9 rounded-full bg-[#1e1f22] hover:bg-[#f23f43] text-[#b5bac1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <UserMinus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </NameplateRow>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
