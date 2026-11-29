import React from 'react';
import { Check, Compass, Copy, Hash, Plus, Ticket, Volume2, X } from 'lucide-react';
import type { Channel, Server } from '../types/hiscord';

interface CreateServerModalProps {
  onClose: () => void;
  onCreate: (name: string, description: string, isPublic: boolean) => Promise<void>;
  onJoinByInvite: (code: string) => Promise<void>;
}

export const CreateOrJoinServerModal: React.FC<CreateServerModalProps> = ({
  onClose,
  onCreate,
  onJoinByInvite,
}) => {
  const [mode, setMode] = React.useState<'create' | 'join'>('create');
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [isPublic, setIsPublic] = React.useState(true);
  const [inviteCode, setInviteCode] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'create') {
        await onCreate(name, description, isPublic);
      } else {
        await onJoinByInvite(inviteCode);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#2b2d31] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#1e1f22] border-b border-white/5 flex items-center justify-between">
          <h2 className="text-base font-bold font-display text-white">
            {mode === 'create' ? 'Create Your Hiscord Server' : 'Join a Server'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#b5bac1] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setMode('create');
              setError(null);
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'create' ? 'bg-[#5865f2] text-white' : 'bg-[#1e1f22] text-[#b5bac1] hover:text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            Create Server
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('join');
              setError(null);
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'join' ? 'bg-[#5865f2] text-white' : 'bg-[#1e1f22] text-[#b5bac1] hover:text-white'
            }`}
          >
            <Ticket className="w-4 h-4" />
            Use Invite Code
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {mode === 'create' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#b5bac1] mb-1.5">
                  Server Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Squad Headquarters"
                  className="w-full bg-[#1e1f22] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#5865f2]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#b5bac1] mb-1.5">
                  Description
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is this community about?"
                  className="w-full bg-[#1e1f22] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#5865f2] resize-none"
                />
              </div>

              <label className="flex items-center justify-between bg-[#1e1f22] px-3.5 py-2.5 rounded-xl border border-white/5 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-white">Public Discovery</div>
                  <div className="text-[11px] text-[#80848e]">
                    Allow anyone on Hiscord to find and join this server.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="w-4 h-4 accent-[#5865f2]"
                />
              </label>
            </>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-[#b5bac1] mb-1.5">
                Invite Code
              </label>
              <input
                type="text"
                required
                maxLength={24}
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="e.g. HISCORD or DEVSHIP"
                className="w-full bg-[#1e1f22] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-[#5865f2]"
              />
            </div>
          )}

          {error && (
            <div className="text-xs text-[#ffb4b5] bg-[#f23f43]/15 border border-[#f23f43]/30 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-[#b5bac1] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {busy ? 'Working...' : mode === 'create' ? 'Create Server' : 'Join Server'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface CreateChannelModalProps {
  serverName: string;
  onClose: () => void;
  onCreate: (name: string, type: Channel['type'], topic: string) => Promise<void>;
}

export const CreateChannelModal: React.FC<CreateChannelModalProps> = ({
  serverName,
  onClose,
  onCreate,
}) => {
  const [name, setName] = React.useState('');
  const [type, setType] = React.useState<Channel['type']>('text');
  const [topic, setTopic] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    await onCreate(name, type, topic);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#2b2d31] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#1e1f22] border-b border-white/5 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold font-display text-white">Create Channel</h2>
            <p className="text-xs text-[#80848e]">in {serverName}</p>
          </div>
          <button type="button" onClick={onClose} className="text-[#b5bac1] hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setType('text')}
              className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer ${
                type === 'text'
                  ? 'bg-[#5865f2]/20 border-[#5865f2] text-white'
                  : 'bg-[#1e1f22] border-white/5 text-[#b5bac1]'
              }`}
            >
              <Hash className="w-5 h-5" />
              <div>
                <div className="text-xs font-semibold">Text</div>
                <div className="text-[10px] text-[#80848e]">Chat & reactions</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setType('voice')}
              className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer ${
                type === 'voice'
                  ? 'bg-[#5865f2]/20 border-[#5865f2] text-white'
                  : 'bg-[#1e1f22] border-white/5 text-[#b5bac1]'
              }`}
            >
              <Volume2 className="w-5 h-5" />
              <div>
                <div className="text-xs font-semibold">Voice</div>
                <div className="text-[10px] text-[#80848e]">Mic & soundboard</div>
              </div>
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#b5bac1] mb-1.5">
              Channel Name
            </label>
            <input
              type="text"
              required
              maxLength={40}
              value={name}
              onChange={(e) =>
                setName(e.target.value.toLowerCase().replace(/[^a-z0-9-\s]/g, '').replace(/\s+/g, '-'))
              }
              placeholder="new-channel"
              className="w-full bg-[#1e1f22] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-[#5865f2]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#b5bac1] mb-1.5">
              Topic (Optional)
            </label>
            <input
              type="text"
              maxLength={200}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="What happens in this channel?"
              className="w-full bg-[#1e1f22] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#5865f2]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-[#b5bac1] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !name.trim()}
              className="px-5 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {busy ? 'Creating...' : 'Create Channel'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface InviteModalProps {
  server: Server;
  onClose: () => void;
}

export const InviteModal: React.FC<InviteModalProps> = ({ server, onClose }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(server.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // fallback
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#2b2d31] border border-white/10 rounded-2xl overflow-hidden shadow-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold font-display text-white">
            Invite friends to {server.name}
          </h2>
          <button type="button" onClick={onClose} className="text-[#b5bac1] hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#b5bac1]">
          Share this server invite code with anyone on Hiscord so they can join instantly.
        </p>

        <div className="flex items-center gap-2 bg-[#1e1f22] border border-white/10 rounded-xl p-2 pl-4">
          <span className="flex-1 font-mono text-sm font-bold text-white tracking-wider">
            {server.inviteCode}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="px-4 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Code'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface DiscoverServersViewProps {
  publicServers: Server[];
  joinedIds: Set<string>;
  onJoinServer: (server: Server) => Promise<void>;
  onOpenServer: (serverId: string) => void;
}

export const DiscoverServersView: React.FC<DiscoverServersViewProps> = ({
  publicServers,
  joinedIds,
  onJoinServer,
  onOpenServer,
}) => {
  const [busyId, setBusyId] = React.useState<string | null>(null);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#313338]">
      <header className="h-12 px-5 border-b border-white/5 flex items-center gap-2.5 shrink-0">
        <Compass className="w-5 h-5 text-[#23a55a]" />
        <h2 className="text-sm font-bold font-display text-white">Discover Hiscord Servers</h2>
      </header>

      <div className="flex-1 overflow-y-auto p-6 hc-scroll">
        <div className="max-w-5xl space-y-5">
          <div>
            <h3 className="text-xl font-extrabold font-display text-white">
              Find your community on Hiscord
            </h3>
            <p className="text-xs text-[#b5bac1] mt-1">
              Join public servers created by the community or create your own from the left rail.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {publicServers.map((srv) => {
              const joined = joinedIds.has(srv.id);
              return (
                <div
                  key={srv.id}
                  className="bg-[#232428] border border-white/10 rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="h-24 bg-gradient-to-br from-[#312e81] via-[#1e1f22] to-[#0f766e] relative">
                    <div className="absolute -bottom-6 left-4 w-12 h-12 rounded-2xl bg-[#1e1f22] border-4 border-[#232428] overflow-hidden flex items-center justify-center">
                      {srv.iconUrl ? (
                        <img
                          src={srv.iconUrl}
                          alt={srv.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="font-display font-bold text-white text-sm">
                          {srv.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 pt-8 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="text-sm font-bold font-display text-white">{srv.name}</div>
                      <p className="text-xs text-[#b5bac1] mt-1 line-clamp-2">
                        {srv.description || 'A Hiscord community server.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-white/5">
                      <span className="text-[11px] font-mono text-[#80848e] tabular-nums">
                        {srv.memberCount} {srv.memberCount === 1 ? 'Member' : 'Members'}
                      </span>
                      {joined ? (
                        <button
                          type="button"
                          onClick={() => onOpenServer(srv.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#2b2d31] hover:bg-[#383a40] text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Open
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === srv.id}
                          onClick={async () => {
                            setBusyId(srv.id);
                            try {
                              await onJoinServer(srv);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-[#23a55a] hover:bg-[#1a8245] text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          {busyId === srv.id ? 'Joining...' : 'Join'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
