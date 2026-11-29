import React from 'react';
import { MessageSquare, UserPlus, Check, Sparkles, X } from 'lucide-react';
import { getBannerConfig, getDpFilterConfig, getNameplateConfig, HISCORD_BADGES } from '../data/cosmetics';
import type { UserProfile } from '../types/hiscord';
import { AvatarWithEffects } from './AvatarWithEffects';
import { NameplateRow } from './NameplateRow';
import { ProfileEffectOverlay } from './ProfileEffectOverlay';

interface UserProfileModalProps {
  profile: UserProfile;
  currentUserUid: string;
  isFriend: boolean;
  isPending: boolean;
  onClose: () => void;
  onStartDm: (profile: UserProfile) => void;
  onAddFriend: (profile: UserProfile) => void;
  onOpenCosmetics?: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  profile,
  currentUserUid,
  isFriend,
  isPending,
  onClose,
  onStartDm,
  onAddFriend,
  onOpenCosmetics,
}) => {
  const banner = getBannerConfig(profile.bannerId);
  const filterCfg = getDpFilterConfig(profile.dpFilter);
  const nameplateCfg = getNameplateConfig(profile.nameplate);
  const isSelf = profile.uid === currentUserUid;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-[#111214] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <ProfileEffectOverlay effect={profile.profileEffect} />

        {/* Banner */}
        <div
          className="h-32 relative overflow-hidden"
          style={{ background: banner.gradient }}
        >
          {banner.imageUrl && (
            <img
              src={banner.imageUrl}
              alt={banner.label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Avatar + Action Buttons */}
        <div className="px-5 pb-5 relative z-10">
          <div className="flex items-end justify-between -mt-12 mb-3">
            <div className="p-1.5 rounded-full bg-[#111214]">
              <AvatarWithEffects
                src={profile.avatarUrl}
                name={profile.displayName}
                dpFilter={profile.dpFilter}
                decoration={profile.avatarDecoration}
                status={profile.status}
                showStatus
                size="xl"
              />
            </div>

            <div className="flex items-center gap-2 pb-1">
              {isSelf ? (
                onOpenCosmetics && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCosmetics();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Edit Cosmetics
                  </button>
                )
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onStartDm(profile);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#5865f2] hover:bg-[#4752c4] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Message
                  </button>
                  {isFriend ? (
                    <span className="px-3 py-2 rounded-lg bg-[#23a55a]/20 text-[#4ade80] text-xs font-semibold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      Friends
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => onAddFriend(profile)}
                      className="px-3 py-2 rounded-lg bg-[#23a55a] hover:bg-[#1a8245] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      {isPending ? 'Pending' : 'Add Friend'}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Animated Nameplate Header */}
          <NameplateRow nameplate={profile.nameplate} className="p-3 mb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-lg font-extrabold font-display text-white truncate">
                  {profile.displayName}
                </h3>
                <div className="text-xs font-mono text-[#b5bac1]">
                  {profile.username}#{profile.tag}
                </div>
              </div>
              {profile.badges?.length > 0 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  {profile.badges.slice(0, 3).map((b) => {
                    const info = HISCORD_BADGES[b];
                    if (!info) return null;
                    return (
                      <span
                        key={b}
                        title={info.label}
                        className="text-[10px] font-bold tracking-wider px-1.5 py-0.5 rounded bg-black/40 border border-white/10"
                        style={{ color: info.color }}
                      >
                        {info.short}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </NameplateRow>

          {/* Info Card */}
          <div className="bg-[#1e1f22] border border-white/5 rounded-xl p-4 space-y-3 text-sm">
            {profile.customStatus && (
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#80848e] mb-0.5">
                  Status
                </div>
                <div className="text-[#f2f3f5]">{profile.customStatus}</div>
              </div>
            )}

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#80848e] mb-0.5">
                About Me
              </div>
              <div className="text-[#dbdee1] text-xs leading-relaxed">
                {profile.bio || 'No bio set yet.'}
              </div>
            </div>

            <div className="pt-2 border-t border-white/5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#80848e]">
              <span>DP Filter: {filterCfg.label}</span>
              <span aria-hidden="true">·</span>
              <span>Nameplate: {nameplateCfg.label}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
