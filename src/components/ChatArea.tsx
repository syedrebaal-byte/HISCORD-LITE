import React from 'react';
import {
  AtSign,
  Edit3,
  Hash,
  Megaphone,
  Pin,
  Reply,
  Search,
  Send,
  Smile,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { PARODY_STICKERS, QUICK_EMOJIS } from '../data/cosmetics';
import type { ChatMessage, UserProfile } from '../types/hiscord';
import { AvatarWithEffects } from './AvatarWithEffects';
import { NameplateRow } from './NameplateRow';

interface ChatAreaProps {
  mode: 'channel' | 'dm';
  title: string;
  subtitle?: string;
  channelType?: 'text' | 'announcement' | 'voice';
  messages: ChatMessage[];
  currentUser: UserProfile;
  userMap: Map<string, UserProfile>;
  isServerOwner?: boolean;
  showMemberList?: boolean;
  onToggleMemberList?: () => void;
  onInviteClick?: () => void;
  onSendMessage: (content: string, replyTo?: ChatMessage | null) => Promise<void>;
  onEditMessage: (messageId: string, newContent: string) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
  onToggleReaction: (message: ChatMessage, emoji: string) => Promise<void>;
  onTogglePin?: (message: ChatMessage) => Promise<void>;
  onInspectProfile: (profile: UserProfile | { uid: string; displayName: string; avatarUrl: string; nameplate: string; dpFilter: string; decoration: string }) => void;
}

function formatMessageTime(ts?: { toDate?: () => Date } | null): string {
  if (!ts?.toDate) return 'Just now';
  const date = ts.toDate();
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return isToday ? `Today at ${timeStr}` : `${date.toLocaleDateString()} ${timeStr}`;
}

function renderFormattedText(text: string): React.ReactNode {
  // Simple safe inline markdown parser (no raw HTML injection)
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[#1e1f22] text-[#e8912d] font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function groupReactions(reactions: string[]): { emoji: string; uids: string[] }[] {
  const map = new Map<string, string[]>();
  for (const token of reactions || []) {
    const colonIdx = token.lastIndexOf(':');
    if (colonIdx <= 0) continue;
    const emoji = token.slice(0, colonIdx);
    const uid = token.slice(colonIdx + 1);
    const list = map.get(emoji) ?? [];
    if (!list.includes(uid)) list.push(uid);
    map.set(emoji, list);
  }
  return Array.from(map.entries()).map(([emoji, uids]) => ({ emoji, uids }));
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  mode,
  title,
  subtitle,
  channelType = 'text',
  messages,
  currentUser,
  userMap,
  isServerOwner = false,
  showMemberList = true,
  onToggleMemberList,
  onInviteClick,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onToggleReaction,
  onTogglePin,
  onInspectProfile,
}) => {
  const [input, setInput] = React.useState('');
  const [replyTo, setReplyTo] = React.useState<ChatMessage | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editText, setEditText] = React.useState('');
  const [showEmojiPicker, setShowEmojiPicker] = React.useState(false);
  const [showStickers, setShowStickers] = React.useState(false);
  const [showPinned, setShowPinned] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [reactionTargetId, setReactionTargetId] = React.useState<string | null>(null);
  const endRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, title]);

  const visibleMessages = React.useMemo(() => {
    if (!searchTerm.trim()) return messages;
    const q = searchTerm.toLowerCase();
    return messages.filter(
      (m) =>
        m.content.toLowerCase().includes(q) ||
        m.authorName.toLowerCase().includes(q)
    );
  }, [messages, searchTerm]);

  const pinnedMessages = React.useMemo(
    () => messages.filter((m) => m.pinned),
    [messages]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = input.trim();
    if (!content) return;
    setInput('');
    const currentReply = replyTo;
    setReplyTo(null);
    await onSendMessage(content, currentReply);
  };

  const handleEditSave = async (messageId: string) => {
    if (!editText.trim()) return;
    await onEditMessage(messageId, editText);
    setEditingId(null);
    setEditText('');
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#313338] relative">
      {/* Top Channel/DM Header */}
      <header className="h-12 px-4 border-b border-white/5 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {mode === 'dm' ? (
            <AtSign className="w-5 h-5 text-[#80848e] shrink-0" />
          ) : channelType === 'announcement' ? (
            <Megaphone className="w-5 h-5 text-[#80848e] shrink-0" />
          ) : (
            <Hash className="w-5 h-5 text-[#80848e] shrink-0" />
          )}
          <h2 className="text-sm font-bold font-display text-white truncate">
            {title}
          </h2>
          {subtitle && (
            <>
              <span className="hidden md:inline text-white/20">|</span>
              <span className="hidden md:inline text-xs text-[#b5bac1] truncate max-w-md">
                {subtitle}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {mode === 'channel' && onInviteClick && (
            <button
              type="button"
              onClick={onInviteClick}
              title="Invite friends to server"
              className="px-2.5 py-1 rounded-md text-xs font-medium text-[#b5bac1] hover:text-white hover:bg-white/10 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span className="hidden sm:inline">Invite</span>
            </button>
          )}

          {mode === 'channel' && (
            <button
              type="button"
              onClick={() => setShowPinned((v) => !v)}
              title="Pinned messages"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                showPinned ? 'bg-white/15 text-white' : 'text-[#b5bac1] hover:text-white hover:bg-white/5'
              }`}
            >
              <Pin className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            title="Search messages"
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              searchOpen ? 'bg-white/15 text-white' : 'text-[#b5bac1] hover:text-white hover:bg-white/5'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          {mode === 'channel' && onToggleMemberList && (
            <button
              type="button"
              onClick={onToggleMemberList}
              title="Toggle member list"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                showMemberList ? 'bg-white/15 text-white' : 'text-[#b5bac1] hover:text-white hover:bg-white/5'
              }`}
            >
              <Users className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Search Bar */}
      {searchOpen && (
        <div className="px-4 py-2 bg-[#2b2d31] border-b border-white/5 flex items-center gap-2">
          <Search className="w-4 h-4 text-[#80848e]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter messages in this conversation..."
            className="flex-1 bg-transparent text-xs text-white placeholder:text-[#80848e] focus:outline-none"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="text-xs text-[#b5bac1] hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Pinned Drawer */}
      {showPinned && (
        <div className="bg-[#2b2d31] border-b border-white/10 px-4 py-3 max-h-52 overflow-y-auto hc-scroll space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              Pinned Messages ({pinnedMessages.length})
            </span>
            <button
              type="button"
              onClick={() => setShowPinned(false)}
              className="text-[#b5bac1] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {pinnedMessages.length === 0 ? (
            <p className="text-xs text-[#80848e]">No pinned messages in this channel yet.</p>
          ) : (
            pinnedMessages.map((pm) => (
              <div key={pm.id} className="bg-[#1e1f22] rounded-lg p-2.5 text-xs space-y-1">
                <div className="font-semibold text-white">{pm.authorName}</div>
                <div className="text-[#dbdee1]">{pm.content}</div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto px-4 py-4 hc-scroll space-y-1">
        {/* Welcome Banner */}
        <div className="pb-6 mb-4 border-b border-white/5">
          <div className="w-14 h-14 rounded-2xl bg-[#41434a] flex items-center justify-center text-white mb-3">
            {mode === 'dm' ? <AtSign className="w-7 h-7" /> : <Hash className="w-7 h-7" />}
          </div>
          <h3 className="text-2xl font-extrabold font-display text-white">
            {mode === 'dm' ? title : `Welcome to #${title}!`}
          </h3>
          <p className="text-sm text-[#b5bac1] mt-1">
            {mode === 'dm'
              ? `This is the beginning of your direct message history with ${title}.`
              : subtitle || `This is the start of the #${title} channel.`}
          </p>
        </div>

        {visibleMessages.map((msg, idx) => {
          const prev = idx > 0 ? visibleMessages[idx - 1] : null;
          const prevTime = prev?.createdAt?.toMillis?.() ?? 0;
          const currTime = msg.createdAt?.toMillis?.() ?? 0;
          const isGrouped =
            Boolean(prev) &&
            prev!.authorId === msg.authorId &&
            !msg.replyToId &&
            currTime - prevTime < 5 * 60 * 1000;

          const liveAuthor = userMap.get(msg.authorId);
          const authorName = liveAuthor?.displayName ?? msg.authorName;
          const authorAvatar = liveAuthor?.avatarUrl ?? msg.authorAvatar;
          const authorFilter = liveAuthor?.dpFilter ?? msg.authorDpFilter;
          const authorDecoration = liveAuthor?.avatarDecoration ?? msg.authorDecoration;
          const authorNameplate = liveAuthor?.nameplate ?? msg.authorNameplate;
          const isMine = msg.authorId === currentUser.uid;
          const groupedReactions = groupReactions(msg.reactions || []);

          return (
            <div
              key={msg.id}
              className={`group relative rounded-lg px-2 py-1 hover:bg-[#2e3035] transition-colors ${
                isGrouped ? 'mt-0' : 'mt-3 pt-1.5'
              }`}
            >
              {/* Reply Reference */}
              {msg.replyToId && (
                <div className="flex items-center gap-2 ml-12 mb-1 text-xs text-[#b5bac1]">
                  <Reply className="w-3.5 h-3.5 text-[#80848e] rotate-180 shrink-0" />
                  <span className="font-semibold text-white">@{msg.replyToAuthor}</span>
                  <span className="truncate opacity-80">{msg.replyToSnippet}</span>
                </div>
              )}

              <div className="flex items-start gap-3.5">
                {!isGrouped ? (
                  <button
                    type="button"
                    onClick={() =>
                      onInspectProfile(
                        liveAuthor ?? {
                          uid: msg.authorId,
                          displayName: authorName,
                          avatarUrl: authorAvatar,
                          nameplate: authorNameplate,
                          dpFilter: authorFilter,
                          decoration: authorDecoration,
                        }
                      )
                    }
                    className="mt-0.5 cursor-pointer shrink-0"
                  >
                    <AvatarWithEffects
                      src={authorAvatar}
                      name={authorName}
                      dpFilter={authorFilter}
                      decoration={authorDecoration}
                      size="md"
                    />
                  </button>
                ) : (
                  <div className="w-10 shrink-0 text-[10px] font-mono text-[#80848e] opacity-0 group-hover:opacity-100 text-right pr-1 pt-1 select-none tabular-nums">
                    {msg.createdAt?.toDate
                      ? msg.createdAt.toDate().toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : ''}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  {!isGrouped && (
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <NameplateRow
                        nameplate={authorNameplate}
                        onClick={() =>
                          onInspectProfile(
                            liveAuthor ?? {
                              uid: msg.authorId,
                              displayName: authorName,
                              avatarUrl: authorAvatar,
                              nameplate: authorNameplate,
                              dpFilter: authorFilter,
                              decoration: authorDecoration,
                            }
                          )
                        }
                        className="px-2 py-0.5 inline-flex items-center"
                      >
                        <span className="text-sm font-semibold text-white hover:underline">
                          {authorName}
                        </span>
                      </NameplateRow>
                      <span className="text-[11px] font-mono text-[#80848e] tabular-nums">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                      {msg.pinned && (
                        <span className="text-[10px] font-semibold text-[#fbbf24] flex items-center gap-0.5">
                          <Pin className="w-3 h-3" /> Pinned
                        </span>
                      )}
                    </div>
                  )}

                  {editingId === msg.id ? (
                    <div className="space-y-1.5 mt-1">
                      <input
                        type="text"
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleEditSave(msg.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="w-full bg-[#1e1f22] border border-[#5865f2] rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none"
                        autoFocus
                      />
                      <div className="text-[11px] text-[#b5bac1] flex gap-3">
                        <button
                          type="button"
                          onClick={() => void handleEditSave(msg.id)}
                          className="text-[#4ade80] hover:underline cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[14px] leading-relaxed text-[#dbdee1] break-words whitespace-pre-wrap">
                      {renderFormattedText(msg.content)}
                      {msg.edited && (
                        <span className="text-[10px] text-[#80848e] ml-1.5">(edited)</span>
                      )}
                    </div>
                  )}

                  {/* Reactions */}
                  {groupedReactions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {groupedReactions.map(({ emoji, uids }) => {
                        const mineReacted = uids.includes(currentUser.uid);
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => void onToggleReaction(msg, emoji)}
                            className={`px-2 py-0.5 rounded-md text-xs flex items-center gap-1 border transition-colors cursor-pointer ${
                              mineReacted
                                ? 'bg-[#5865f2]/25 border-[#5865f2] text-white'
                                : 'bg-[#2b2d31] border-white/10 text-[#b5bac1] hover:border-white/25'
                            }`}
                          >
                            <span>{emoji}</span>
                            <span className="font-mono text-[11px] tabular-nums">{uids.length}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Hover Action Toolbar */}
              <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity absolute -top-3 right-3 bg-[#2b2d31] border border-white/10 rounded-lg shadow-lg flex items-center p-0.5 z-20">
                <button
                  type="button"
                  onClick={() =>
                    setReactionTargetId((prevId) => (prevId === msg.id ? null : msg.id))
                  }
                  title="Add Reaction"
                  className="p-1.5 rounded hover:bg-white/10 text-[#b5bac1] hover:text-white cursor-pointer"
                >
                  <Smile className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setReplyTo(msg)}
                  title="Reply"
                  className="p-1.5 rounded hover:bg-white/10 text-[#b5bac1] hover:text-white cursor-pointer"
                >
                  <Reply className="w-4 h-4" />
                </button>
                {isMine && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(msg.id);
                      setEditText(msg.content);
                    }}
                    title="Edit"
                    className="p-1.5 rounded hover:bg-white/10 text-[#b5bac1] hover:text-white cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                )}
                {mode === 'channel' && isServerOwner && onTogglePin && (
                  <button
                    type="button"
                    onClick={() => void onTogglePin(msg)}
                    title={msg.pinned ? 'Unpin' : 'Pin'}
                    className="p-1.5 rounded hover:bg-white/10 text-[#b5bac1] hover:text-white cursor-pointer"
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                )}
                {(isMine || (mode === 'channel' && isServerOwner)) && (
                  <button
                    type="button"
                    onClick={() => void onDeleteMessage(msg.id)}
                    title="Delete"
                    className="p-1.5 rounded hover:bg-[#f23f43]/20 text-[#b5bac1] hover:text-[#f23f43] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Inline Reaction Picker */}
              {reactionTargetId === msg.id && (
                <div className="mt-1.5 ml-12 inline-flex flex-wrap gap-1 bg-[#1e1f22] border border-white/10 rounded-xl p-1.5 shadow-xl z-30">
                  {QUICK_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        void onToggleReaction(msg, em);
                        setReactionTargetId(null);
                      }}
                      className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center text-base cursor-pointer"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="px-4 pb-4 pt-1 shrink-0 relative">
        {replyTo && (
          <div className="bg-[#2b2d31] border-t border-x border-white/10 rounded-t-xl px-4 py-2 flex items-center justify-between text-xs text-[#b5bac1]">
            <div className="truncate">
              Replying to <span className="font-semibold text-white">{replyTo.authorName}</span>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="text-[#80848e] hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {showEmojiPicker && (
          <div className="absolute bottom-18 right-6 bg-[#2b2d31] border border-white/10 rounded-xl p-3 shadow-2xl grid grid-cols-6 gap-1.5 z-30">
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => {
                  setInput((prev) => prev + em);
                  setShowEmojiPicker(false);
                }}
                className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-lg cursor-pointer"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        {showStickers && (
          <div className="absolute bottom-18 right-16 bg-[#2b2d31] border border-white/10 rounded-xl p-3 shadow-2xl w-64 space-y-1.5 z-30">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#b5bac1] mb-1">
              Hiscord Stickers (Unlocked)
            </div>
            {PARODY_STICKERS.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  void onSendMessage(st.text, replyTo);
                  setReplyTo(null);
                  setShowStickers(false);
                }}
                className="w-full text-left px-3 py-2 rounded-lg bg-[#1e1f22] hover:bg-[#5865f2] text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                {st.label}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className={`bg-[#383a40] flex items-center gap-2 px-4 py-2.5 border border-white/5 ${
            replyTo ? 'rounded-b-xl' : 'rounded-xl'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setShowStickers((v) => !v);
              setShowEmojiPicker(false);
            }}
            title="Send Hiscord Sticker"
            className="text-[#b5bac1] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <Sparkles className="w-5 h-5" />
          </button>

          <input
            type="text"
            maxLength={2000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={mode === 'dm' ? `Message @${title}` : `Message #${title}`}
            className="flex-1 bg-transparent text-sm text-[#f2f3f5] placeholder:text-[#80848e] focus:outline-none"
          />

          <button
            type="button"
            onClick={() => {
              setShowEmojiPicker((v) => !v);
              setShowStickers(false);
            }}
            title="Insert Emoji"
            className="text-[#b5bac1] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <Smile className="w-5 h-5" />
          </button>

          <button
            type="submit"
            disabled={!input.trim()}
            aria-label="Send message"
            className="w-8 h-8 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
