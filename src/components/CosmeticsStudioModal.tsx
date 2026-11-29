import React from 'react';
import { X, Upload, Check, Sparkles, Sliders, Frame, Palette, User } from 'lucide-react';
import {
  AVATAR_DECORATIONS,
  BANNERS,
  DP_FILTERS,
  NAMEPLATES,
  PROFILE_EFFECTS,
  getBannerConfig,
} from '../data/cosmetics';
import type { UserProfile } from '../types/hiscord';
import { AvatarWithEffects } from './AvatarWithEffects';
import { NameplateRow } from './NameplateRow';
import { ProfileEffectOverlay } from './ProfileEffectOverlay';

interface CosmeticsStudioModalProps {
  profile: UserProfile;
  onClose: () => void;
  onSave: (updates: Partial<UserProfile>) => Promise<void>;
}

type TabKey = 'filters' | 'decorations' | 'nameplates' | 'effects' | 'identity';

function compressAvatarToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const CosmeticsStudioModal: React.FC<CosmeticsStudioModalProps> = ({
  profile,
  onClose,
  onSave,
}) => {
  const [tab, setTab] = React.useState<TabKey>('filters');
  const [draft, setDraft] = React.useState({
    displayName: profile.displayName,
    username: profile.username,
    bio: profile.bio,
    customStatus: profile.customStatus,
    avatarUrl: profile.avatarUrl,
    dpFilter: profile.dpFilter || 'none',
    avatarDecoration: profile.avatarDecoration || 'none',
    nameplate: profile.nameplate || 'none',
    profileEffect: profile.profileEffect || 'none',
    bannerId: profile.bannerId || 'aurora',
    themeAccent: profile.themeAccent || '#5865f2',
  });
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const activeBanner = getBannerConfig(draft.bannerId);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await compressAvatarToDataUrl(file);
      setDraft((prev) => ({ ...prev, avatarUrl: dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(draft);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] bg-[#2b2d31] border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-6 py-4 bg-[#1e1f22] border-b border-white/5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#5865f2] to-[#ec4899] flex items-center justify-center text-white">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-display text-white">
                Hiscord Cosmetics & DP Studio
              </h2>
              <p className="text-xs text-[#b5bac1]">
                Every animated nameplate, avatar decoration, DP filter, and profile effect is unlocked for free.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close studio"
            className="w-8 h-8 rounded-lg hover:bg-white/10 text-[#b5bac1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Split */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Controls */}
          <div className="lg:col-span-7 flex flex-col min-h-0 border-r border-white/5">
            {/* Tabs */}
            <div className="px-6 pt-4 pb-2 flex items-center gap-1.5 overflow-x-auto border-b border-white/5">
              {[
                { id: 'filters' as const, label: 'DP Filters', icon: Sliders },
                { id: 'decorations' as const, label: 'Avatar Rings', icon: Frame },
                { id: 'nameplates' as const, label: 'Nameplates', icon: Sparkles },
                { id: 'effects' as const, label: 'Effects & Banners', icon: Palette },
                { id: 'identity' as const, label: 'Profile & Bio', icon: User },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#5865f2] text-white'
                        : 'text-[#b5bac1] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-6 hc-scroll space-y-5">
              {tab === 'filters' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4 bg-[#1e1f22] p-4 rounded-xl border border-white/5">
                    <div>
                      <div className="text-sm font-semibold text-white">Display Picture (DP)</div>
                      <div className="text-xs text-[#b5bac1]">
                        Upload a custom photo or keep your Google avatar, then apply live filters.
                      </div>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3.5 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload DP
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {DP_FILTERS.map((f) => {
                      const selected = draft.dpFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setDraft((p) => ({ ...p, dpFilter: f.id }))}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                            selected
                              ? 'bg-[#5865f2]/20 border-[#5865f2] text-white'
                              : 'bg-[#1e1f22] border-white/5 text-[#b5bac1] hover:border-white/20 hover:text-white'
                          }`}
                        >
                          <AvatarWithEffects
                            src={draft.avatarUrl}
                            name={draft.displayName}
                            dpFilter={f.id}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold truncate">{f.label}</div>
                            <div className="text-[10px] text-[#80848e]">Unlocked</div>
                          </div>
                          {selected && <Check className="w-4 h-4 text-[#5865f2] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'decorations' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {AVATAR_DECORATIONS.map((dec) => {
                    const selected = draft.avatarDecoration === dec.id;
                    return (
                      <button
                        key={dec.id}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, avatarDecoration: dec.id }))}
                        className={`p-4 rounded-xl border flex flex-col items-center gap-3 transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#5865f2]/20 border-[#5865f2] text-white'
                            : 'bg-[#1e1f22] border-white/5 text-[#b5bac1] hover:border-white/20 hover:text-white'
                        }`}
                      >
                        <AvatarWithEffects
                          src={draft.avatarUrl}
                          name={draft.displayName}
                          dpFilter={draft.dpFilter}
                          decoration={dec.id}
                          size="md"
                        />
                        <div className="text-center">
                          <div className="text-xs font-semibold">{dec.label}</div>
                          <div className="text-[10px] text-[#80848e]">{dec.category}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'nameplates' && (
                <div className="space-y-2.5">
                  {NAMEPLATES.map((np) => {
                    const selected = draft.nameplate === np.id;
                    return (
                      <button
                        key={np.id}
                        type="button"
                        onClick={() => setDraft((p) => ({ ...p, nameplate: np.id }))}
                        className={`w-full text-left rounded-xl border p-1.5 transition-all cursor-pointer ${
                          selected
                            ? 'border-[#5865f2] bg-[#5865f2]/10'
                            : 'border-white/5 bg-[#1e1f22] hover:border-white/20'
                        }`}
                      >
                        <NameplateRow nameplate={np.id} className="px-3.5 py-2.5">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <AvatarWithEffects
                                src={draft.avatarUrl}
                                name={draft.displayName}
                                dpFilter={draft.dpFilter}
                                decoration={draft.avatarDecoration}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-white truncate">
                                  {np.label}
                                </div>
                                <div className="text-[11px] text-[#b5bac1] truncate">
                                  {np.description}
                                </div>
                              </div>
                            </div>
                            {selected && <Check className="w-4 h-4 text-white shrink-0" />}
                          </div>
                        </NameplateRow>
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'effects' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b5bac1] mb-3">
                      Profile Entrance Effects
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {PROFILE_EFFECTS.map((ef) => {
                        const selected = draft.profileEffect === ef.id;
                        return (
                          <button
                            key={ef.id}
                            type="button"
                            onClick={() => setDraft((p) => ({ ...p, profileEffect: ef.id }))}
                            className={`px-3.5 py-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                              selected
                                ? 'bg-[#5865f2]/20 border-[#5865f2] text-white'
                                : 'bg-[#1e1f22] border-white/5 text-[#b5bac1] hover:border-white/20 hover:text-white'
                            }`}
                          >
                            <span className="text-xs font-semibold">{ef.label}</span>
                            <span
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: ef.accent }}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#b5bac1] mb-3">
                      Profile Banners
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      {BANNERS.map((b) => {
                        const selected = draft.bannerId === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setDraft((p) => ({ ...p, bannerId: b.id }))}
                            className={`rounded-xl overflow-hidden border text-left transition-all cursor-pointer ${
                              selected
                                ? 'border-[#5865f2] ring-2 ring-[#5865f2]/40'
                                : 'border-white/10 hover:border-white/30'
                            }`}
                          >
                            <div
                              className="h-20 relative"
                              style={{ background: b.gradient }}
                            >
                              {b.imageUrl && (
                                <img
                                  src={b.imageUrl}
                                  alt={b.label}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div className="px-3 py-2 bg-[#1e1f22] flex items-center justify-between">
                              <span className="text-xs font-semibold text-white">{b.label}</span>
                              {selected && <Check className="w-3.5 h-3.5 text-[#5865f2]" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'identity' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#b5bac1] mb-1.5">
                        Display Name
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={draft.displayName}
                        onChange={(e) => setDraft((p) => ({ ...p, displayName: e.target.value }))}
                        className="w-full bg-[#1e1f22] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#5865f2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#b5bac1] mb-1.5">
                        Username Handle (lowercase)
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        value={draft.username}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            username: e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''),
                          }))
                        }
                        className="w-full bg-[#1e1f22] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#5865f2]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#b5bac1] mb-1.5">
                      Custom Status
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      placeholder="What are you up to?"
                      value={draft.customStatus}
                      onChange={(e) => setDraft((p) => ({ ...p, customStatus: e.target.value }))}
                      className="w-full bg-[#1e1f22] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#5865f2]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#b5bac1] mb-1.5">
                      About Me
                    </label>
                    <textarea
                      rows={3}
                      maxLength={190}
                      value={draft.bio}
                      onChange={(e) => setDraft((p) => ({ ...p, bio: e.target.value }))}
                      className="w-full bg-[#1e1f22] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#5865f2] resize-none"
                    />
                    <div className="text-[11px] text-[#80848e] text-right mt-1 tabular-nums">
                      {draft.bio.length}/190
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Live Preview */}
          <div className="lg:col-span-5 bg-[#232428] p-6 flex flex-col justify-between gap-4 overflow-y-auto hc-scroll">
            <div className="space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#b5bac1]">
                Live Profile Preview
              </div>

              <div className="relative bg-[#111214] border border-white/10 rounded-2xl overflow-hidden shadow-xl">
                <ProfileEffectOverlay effect={draft.profileEffect} />
                <div className="h-28 relative overflow-hidden" style={{ background: activeBanner.gradient }}>
                  {activeBanner.imageUrl && (
                    <img
                      src={activeBanner.imageUrl}
                      alt={activeBanner.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="px-4 pb-4 relative z-10">
                  <div className="-mt-10 mb-3 inline-block p-1.5 rounded-full bg-[#111214]">
                    <AvatarWithEffects
                      src={draft.avatarUrl}
                      name={draft.displayName}
                      dpFilter={draft.dpFilter}
                      decoration={draft.avatarDecoration}
                      status={profile.status}
                      showStatus
                      size="lg"
                    />
                  </div>

                  <NameplateRow nameplate={draft.nameplate} className="p-3 mb-3">
                    <div className="text-base font-extrabold font-display text-white">
                      {draft.displayName || 'User'}
                    </div>
                    <div className="text-xs font-mono text-[#b5bac1]">
                      {draft.username || 'user'}#{profile.tag}
                    </div>
                  </NameplateRow>

                  <div className="bg-[#1e1f22] rounded-xl p-3 text-xs space-y-2 border border-white/5">
                    {draft.customStatus && (
                      <div className="text-[#f2f3f5] font-medium">{draft.customStatus}</div>
                    )}
                    <div className="text-[#b5bac1] leading-relaxed">
                      {draft.bio || 'Your bio appears here.'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Member List Row Preview */}
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#b5bac1]">
                  Member List Appearance
                </div>
                <NameplateRow nameplate={draft.nameplate} className="px-3 py-2 border border-white/5">
                  <div className="flex items-center gap-2.5">
                    <AvatarWithEffects
                      src={draft.avatarUrl}
                      name={draft.displayName}
                      dpFilter={draft.dpFilter}
                      decoration={draft.avatarDecoration}
                      status={profile.status}
                      showStatus
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {draft.displayName || 'User'}
                      </div>
                      <div className="text-[11px] text-[#b5bac1] truncate">
                        {draft.customStatus || 'Online'}
                      </div>
                    </div>
                  </div>
                </NameplateRow>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/5">
              {error && (
                <div className="text-xs text-[#ffb4b5] bg-[#f23f43]/15 border border-[#f23f43]/30 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-[#b5bac1] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="px-5 py-2 rounded-lg bg-[#23a55a] hover:bg-[#1a8245] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Cosmetics'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
