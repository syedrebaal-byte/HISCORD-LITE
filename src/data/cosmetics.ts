export interface DpFilterOption {
  id: string;
  label: string;
  cssFilter: string;
  overlayType?: 'vhs' | 'hologram' | 'sketch';
  previewSwatch: string;
}

export interface AvatarDecorationOption {
  id: string;
  label: string;
  category: string;
  accent: string;
}

export interface NameplateOption {
  id: string;
  label: string;
  className: string;
  accent: string;
  description: string;
}

export interface ProfileEffectOption {
  id: string;
  label: string;
  accent: string;
}

export interface BannerOption {
  id: string;
  label: string;
  imageUrl?: string;
  gradient: string;
}

export const DP_FILTERS: DpFilterOption[] = [
  { id: 'none', label: 'Original', cssFilter: 'none', previewSwatch: 'from-slate-600 to-slate-800' },
  { id: 'noir', label: 'Noir Film', cssFilter: 'grayscale(100%) contrast(1.28) brightness(1.04)', previewSwatch: 'from-zinc-400 to-zinc-900' },
  { id: 'cyberpunk', label: 'Cyber Synth', cssFilter: 'saturate(1.9) contrast(1.18) hue-rotate(-18deg)', previewSwatch: 'from-fuchsia-500 to-cyan-500' },
  { id: 'golden', label: 'Golden Hour', cssFilter: 'sepia(0.38) saturate(1.55) brightness(1.06) contrast(1.05)', previewSwatch: 'from-amber-400 to-orange-600' },
  { id: 'vaporwave', label: 'Vaporwave', cssFilter: 'hue-rotate(285deg) saturate(1.65) contrast(1.08)', previewSwatch: 'from-pink-400 to-indigo-600' },
  { id: 'vhs', label: 'VHS Tape', cssFilter: 'contrast(1.18) saturate(1.38) sepia(0.16)', overlayType: 'vhs', previewSwatch: 'from-rose-500 to-slate-800' },
  { id: 'thermal', label: 'Thermal', cssFilter: 'invert(0.9) hue-rotate(180deg) saturate(2.2) contrast(1.18)', previewSwatch: 'from-red-500 to-yellow-400' },
  { id: 'duotone_indigo', label: 'Blurple Tint', cssFilter: 'grayscale(100%) sepia(100%) hue-rotate(205deg) saturate(2.4) contrast(1.1)', previewSwatch: 'from-[#5865f2] to-indigo-950' },
  { id: 'sketch', label: 'Ink Contrast', cssFilter: 'grayscale(100%) contrast(2.15) brightness(1.15)', overlayType: 'sketch', previewSwatch: 'from-stone-200 to-stone-700' },
  { id: 'hologram', label: 'Hologram', cssFilter: 'hue-rotate(155deg) saturate(1.7) brightness(1.12)', overlayType: 'hologram', previewSwatch: 'from-teal-400 to-sky-600' },
];

export const AVATAR_DECORATIONS: AvatarDecorationOption[] = [
  { id: 'none', label: 'None', category: 'Clean', accent: '#80848e' },
  { id: 'sakura_petals', label: 'Sakura Petals', category: 'Nature', accent: '#f472b6' },
  { id: 'electric_plasma', label: 'Electric Plasma', category: 'Energy', accent: '#38bdf8' },
  { id: 'fire_ember', label: 'Solar Flare', category: 'Elemental', accent: '#fb923c' },
  { id: 'cyber_glitch', label: 'Cyber Bracket', category: 'Sci-Fi', accent: '#22d3ee' },
  { id: 'cosmic_orbit', label: 'Cosmic Orbit', category: 'Space', accent: '#818cf8' },
  { id: 'golden_crown', label: 'Gilded Laurel', category: 'Royal', accent: '#facc15' },
  { id: 'angel_halo', label: 'Radiant Halo', category: 'Celestial', accent: '#fde047' },
  { id: 'void_vortex', label: 'Void Vortex', category: 'Shadow', accent: '#c084fc' },
];

export const NAMEPLATES: NameplateOption[] = [
  { id: 'none', label: 'Classic', className: '', accent: '#80848e', description: 'Clean transparent nameplate' },
  { id: 'aurora_wave', label: 'Aurora Borealis', className: 'nameplate-aurora_wave', accent: '#34d399', description: 'Flowing emerald and indigo silk wave' },
  { id: 'sakura_drift', label: 'Sakura Dusk', className: 'nameplate-sakura_drift', accent: '#f472b6', description: 'Warm twilight cherry blossom shimmer' },
  { id: 'cyber_scan', label: 'Cyber Scanline', className: 'nameplate-cyber_scan', accent: '#22d3ee', description: 'Sweeping cyan telemetry laser' },
  { id: 'flame_aura', label: 'Ember Forge', className: 'nameplate-flame_aura', accent: '#f97316', description: 'Smoldering amber and crimson glow' },
  { id: 'starfield', label: 'Deep Starfield', className: 'nameplate-starfield', accent: '#818cf8', description: 'Twinkling cosmic twilight gradient' },
  { id: 'prism_glass', label: 'Prism Glass', className: 'nameplate-prism_glass', accent: '#a78bfa', description: 'Refractive holographic glass sheen' },
  { id: 'obsidian_gold', label: 'Obsidian Gold', className: 'nameplate-obsidian_gold', accent: '#eab308', description: 'Matte obsidian with liquid gold foil' },
  { id: 'neon_pulse', label: 'Hiscord Blurple', className: 'nameplate-neon_pulse', accent: '#5865f2', description: 'Signature animated Hiscord pulse' },
];

export const PROFILE_EFFECTS: ProfileEffectOption[] = [
  { id: 'none', label: 'None', accent: '#80848e' },
  { id: 'sakura_fall', label: 'Sakura Drift', accent: '#f472b6' },
  { id: 'sparkles', label: 'Starlight Glints', accent: '#fbbf24' },
  { id: 'rain', label: 'Midnight Rain', accent: '#38bdf8' },
  { id: 'confetti', label: 'Party Pop', accent: '#a855f7' },
  { id: 'matrix', label: 'Signal Stream', accent: '#34d399' },
];

export const BANNERS: BannerOption[] = [
  {
    id: 'aurora',
    label: 'Aurora Silk',
    imageUrl: '/src/assets/images/hiscord_banner_aurora_1795944648391.jpg',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #312e81 55%, #0f766e 100%)',
  },
  {
    id: 'sakura',
    label: 'Twilight Sakura',
    imageUrl: '/src/assets/images/hiscord_banner_sakura_1795944647268.jpg',
    gradient: 'linear-gradient(135deg, #2e1065 0%, #701a75 55%, #be185d 100%)',
  },
  {
    id: 'obsidian',
    label: 'Matte Obsidian',
    gradient: 'linear-gradient(135deg, #111214 0%, #1e1f22 60%, #2b2d31 100%)',
  },
  {
    id: 'cobalt_mesh',
    label: 'Hiscord Blurple',
    gradient: 'linear-gradient(135deg, #3730a3 0%, #5865f2 55%, #0284c7 100%)',
  },
  {
    id: 'crimson_dusk',
    label: 'Crimson Dusk',
    gradient: 'linear-gradient(135deg, #450a0a 0%, #991b1b 55%, #d97706 100%)',
  },
  {
    id: 'emerald_mist',
    label: 'Emerald Mist',
    gradient: 'linear-gradient(135deg, #064e3b 0%, #059669 55%, #0ea5e9 100%)',
  },
];

export const HISCORD_BADGES: Record<string, { label: string; color: string; short: string }> = {
  hiscord_nitro: { label: 'Hiscord Nitro (Unlocked)', color: '#ec4899', short: 'NITRO' },
  early_supporter: { label: 'Founding Member', color: '#818cf8', short: 'OG' },
  hype_squad: { label: 'HypeCrew Brilliance', color: '#f59e0b', short: 'HYPE' },
  bug_hunter: { label: 'Bug Squasher', color: '#22c55e', short: 'DEV' },
  verified_chatter: { label: 'Verified Chatter', color: '#38bdf8', short: 'VERIFIED' },
};

export const STARTER_SERVERS = [
  {
    id: 'hiscord_lounge',
    name: 'Hiscord Lounge',
    description: 'The official town square for Hiscord hangouts, profile flexes, and voice nights.',
    iconUrl: '/src/assets/images/hiscord_server_lounge_1795944646831.jpg',
    bannerId: 'aurora',
    inviteCode: 'HISCORD',
    channels: [
      { id: 'welcome', name: 'welcome-and-rules', type: 'announcement' as const, category: 'INFORMATION', topic: 'Read the community vibe guide and flex your unlocked nameplate.', order: 0 },
      { id: 'general', name: 'general', type: 'text' as const, category: 'TEXT CHANNELS', topic: 'Hang out, drop memes, and chat live with everyone online.', order: 1 },
      { id: 'drip-showcase', name: 'drip-showcase', type: 'text' as const, category: 'TEXT CHANNELS', topic: 'Show off your animated nameplates, avatar rings, and DP filters.', order: 2 },
      { id: 'lounge-vc', name: 'chill-lounge', type: 'voice' as const, category: 'VOICE CHANNELS', topic: 'Drop in for live voice & soundboard.', order: 3 },
      { id: 'music-vc', name: 'late-night-radio', type: 'voice' as const, category: 'VOICE CHANNELS', topic: 'Co-working & late night talks.', order: 4 },
    ],
  },
  {
    id: 'dev_and_ship',
    name: 'Dev & Ship',
    description: 'Builders, designers, and open-source contributors shipping apps together.',
    iconUrl: '/src/assets/images/hiscord_server_dev_1795944646894.jpg',
    bannerId: 'cobalt_mesh',
    inviteCode: 'DEVSHIP',
    channels: [
      { id: 'general', name: 'general-dev', type: 'text' as const, category: 'ENGINEERING', topic: 'Architecture talks, Vercel deploys, and code reviews.', order: 0 },
      { id: 'showcase', name: 'ship-showcase', type: 'text' as const, category: 'ENGINEERING', topic: 'Share what you shipped this week.', order: 1 },
      { id: 'pair-vc', name: 'pair-programming', type: 'voice' as const, category: 'VOICE ROOMS', topic: 'Live pairing & rubber ducking.', order: 2 },
    ],
  },
  {
    id: 'midnight_arcade',
    name: 'Midnight Arcade',
    description: 'Late-night co-op lobbies, tournament brackets, and party chat.',
    iconUrl: '/src/assets/images/hiscord_server_arcade_1795944647324.jpg',
    bannerId: 'sakura',
    inviteCode: 'ARCADE',
    channels: [
      { id: 'lobby', name: 'squad-finder', type: 'text' as const, category: 'LOBBY', topic: 'Find teammates for ranked or casual co-op.', order: 0 },
      { id: 'clips', name: 'highlight-clips', type: 'text' as const, category: 'LOBBY', topic: 'Best clutches and funny moments.', order: 1 },
      { id: 'party-vc', name: 'squad-voice-1', type: 'voice' as const, category: 'VOICE CHANNELS', topic: 'Open mic gaming squad.', order: 2 },
    ],
  },
];

export const QUICK_EMOJIS = ['🔥', '😂', '❤️', '💜', '👀', '🚀', '✨', '👍', '💀', '🎉', '🫡', '💯'];

export const PARODY_STICKERS = [
  { id: 'gg', label: 'GG EZ', text: '[Sticker: GG EZ — Instant Victory]' },
  { id: 'vibe', label: 'Pure Vibes', text: '[Sticker: Pure Vibes ✨]' },
  { id: 'ship', label: 'Shipped It', text: '[Sticker: Shipped to Production 🚀]' },
  { id: 'nitro', label: 'Free Nitro', text: '[Sticker: All Cosmetics Unlocked 👑]' },
];

export function getDpFilterConfig(filterId?: string): DpFilterOption {
  return DP_FILTERS.find((f) => f.id === filterId) ?? DP_FILTERS[0];
}

export function getNameplateConfig(nameplateId?: string): NameplateOption {
  return NAMEPLATES.find((n) => n.id === nameplateId) ?? NAMEPLATES[0];
}

export function getBannerConfig(bannerId?: string): BannerOption {
  return BANNERS.find((b) => b.id === bannerId) ?? BANNERS[0];
}
