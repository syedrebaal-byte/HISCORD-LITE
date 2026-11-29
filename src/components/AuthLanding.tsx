import React from 'react';
import { signInWithPopup } from 'firebase/auth';
import { Sparkles, Users, Mic, MessageSquare, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { AvatarWithEffects } from './AvatarWithEffects';
import { NameplateRow } from './NameplateRow';

export const AuthLanding: React.FC = () => {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [previewFilter, setPreviewFilter] = React.useState('cyberpunk');
  const [previewNameplate, setPreviewNameplate] = React.useState('neon_pulse');

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#111214] text-[#f2f3f5] flex items-center justify-center p-6 overflow-y-auto">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Sign-in Card */}
        <div className="lg:col-span-6 bg-[#2b2d31] border border-white/10 rounded-2xl p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#5865f2] flex items-center justify-center shadow-lg">
              <svg viewBox="0 0 24 24" className="w-6 h-6 text-white" fill="currentColor">
                <path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.01.06.02.09.01 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-extrabold font-display tracking-tight text-white">
                Hiscord
              </h1>
              <p className="text-xs text-[#b5bac1]">All nameplates, DP filters & avatar rings unlocked</p>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold font-display text-white">
              Welcome back to the lounge
            </h2>
            <p className="text-sm text-[#b5bac1] leading-relaxed">
              Add friends by username, hop into live voice channels, customize your animated nameplate and DP filters, and chat in real time.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs text-[#b5bac1]">
            <div className="flex items-center gap-2 bg-[#1e1f22] px-3 py-2.5 rounded-lg">
              <Sparkles className="w-4 h-4 text-[#f472b6] shrink-0" />
              <span>Unlocked Cosmetics</span>
            </div>
            <div className="flex items-center gap-2 bg-[#1e1f22] px-3 py-2.5 rounded-lg">
              <Users className="w-4 h-4 text-[#38bdf8] shrink-0" />
              <span>Friends & DMs</span>
            </div>
            <div className="flex items-center gap-2 bg-[#1e1f22] px-3 py-2.5 rounded-lg">
              <MessageSquare className="w-4 h-4 text-[#34d399] shrink-0" />
              <span>Servers & Channels</span>
            </div>
            <div className="flex items-center gap-2 bg-[#1e1f22] px-3 py-2.5 rounded-lg">
              <Mic className="w-4 h-4 text-[#fbbf24] shrink-0" />
              <span>Voice & Soundboard</span>
            </div>
          </div>

          {error && (
            <div className="bg-[#f23f43]/15 border border-[#f23f43]/40 text-[#ffb4b5] text-xs rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-3 transition-all shadow-lg cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
              <path fill="#fff" d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z" />
            </svg>
            {loading ? 'Connecting to Hiscord...' : 'Continue with Google'}
          </button>

          <div className="flex items-center gap-2 text-[11px] text-[#80848e]">
            <ShieldCheck className="w-4 h-4 text-[#23a55a] shrink-0" />
            <span>Real-time cloud sync enabled for cross-device chat and Vercel hosting.</span>
          </div>
        </div>

        {/* Right: Interactive Live Cosmetics Preview */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-[#232428] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
            <div className="h-32 relative overflow-hidden">
              <img
                src="/src/assets/images/hiscord_banner_sakura_1795944647268.jpg"
                alt="Twilight Sakura banner preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#232428] via-transparent to-transparent" />
            </div>

            <div className="px-6 pb-6 -mt-10 relative z-10 space-y-4">
              <div className="flex items-end justify-between">
                <div className="p-1.5 rounded-full bg-[#232428]">
                  <AvatarWithEffects
                    src="/src/assets/images/hiscord_server_lounge_1795944646831.jpg"
                    name="Nova"
                    dpFilter={previewFilter}
                    decoration="sakura_petals"
                    status="online"
                    showStatus
                    size="xl"
                  />
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewFilter((f) =>
                        f === 'cyberpunk' ? 'noir' : f === 'noir' ? 'hologram' : 'cyberpunk'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#1e1f22] hover:bg-[#313338] text-xs font-medium text-[#f2f3f5] border border-white/10 transition-colors cursor-pointer"
                  >
                    Cycle DP Filter
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewNameplate((n) =>
                        n === 'neon_pulse' ? 'aurora_wave' : n === 'aurora_wave' ? 'obsidian_gold' : 'neon_pulse'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#1e1f22] hover:bg-[#313338] text-xs font-medium text-[#f2f3f5] border border-white/10 transition-colors cursor-pointer"
                  >
                    Cycle Nameplate
                  </button>
                </div>
              </div>

              <NameplateRow nameplate={previewNameplate} className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-base font-bold font-display text-white">Nova Prime</div>
                    <div className="text-xs font-mono text-[#b5bac1]">@novaprime#0420</div>
                  </div>
                  <span className="text-[11px] font-semibold text-white/80">NITRO UNLOCKED</span>
                </div>
              </NameplateRow>

              <div className="bg-[#1e1f22] rounded-xl p-3.5 text-xs text-[#b5bac1] space-y-2 border border-white/5">
                <div className="font-semibold text-[#f2f3f5]">Live Preview Controls</div>
                <p>
                  Every user starts with full access to 10 DP filters, 9 animated avatar rings, 9 animated nameplates, and 6 profile particle effects.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
