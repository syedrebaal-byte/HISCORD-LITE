import React from 'react';
import {
  Headphones,
  HeadphoneOff,
  Mic,
  MicOff,
  PhoneOff,
  Sparkles,
  Video,
  VideoOff,
  Volume2,
} from 'lucide-react';
import type { Channel, UserProfile, VoiceState } from '../types/hiscord';
import { hiscordSounds } from '../utils/sounds';
import { AvatarWithEffects } from './AvatarWithEffects';

interface VoiceRoomStageProps {
  channel: Channel;
  participants: VoiceState[];
  currentUser: UserProfile;
  muted: boolean;
  deafened: boolean;
  videoOn: boolean;
  localSpeaking: boolean;
  soundEnabled: boolean;
  localVideoStream: MediaStream | null;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onToggleVideo: () => void;
  onDisconnect: () => void;
}

export const VoiceRoomStage: React.FC<VoiceRoomStageProps> = ({
  channel,
  participants,
  currentUser,
  muted,
  deafened,
  videoOn,
  localSpeaking,
  soundEnabled,
  localVideoStream,
  onToggleMute,
  onToggleDeafen,
  onToggleVideo,
  onDisconnect,
}) => {
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    if (videoRef.current && localVideoStream) {
      videoRef.current.srcObject = localVideoStream;
    }
  }, [localVideoStream]);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#0d0e10]">
      {/* Header */}
      <header className="h-12 px-4 border-b border-white/10 flex items-center justify-between bg-[#1e1f22] shrink-0">
        <div className="flex items-center gap-2.5">
          <Volume2 className="w-5 h-5 text-[#23a55a]" />
          <h2 className="text-sm font-bold font-display text-white">{channel.name}</h2>
          <span className="text-xs text-[#b5bac1]">
            · {participants.length} {participants.length === 1 ? 'person' : 'people'} connected
          </span>
        </div>
        <div className="text-xs text-[#b5bac1] hidden sm:block">{channel.topic}</div>
      </header>

      {/* Stage Grid */}
      <div className="flex-1 overflow-y-auto p-6 hc-scroll flex flex-col justify-between gap-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 my-auto">
          {participants.map((p) => {
            const isSelf = p.uid === currentUser.uid;
            const speakingNow = isSelf ? localSpeaking && !muted : p.speaking && !p.muted;
            return (
              <div
                key={p.uid}
                className={`relative aspect-video rounded-2xl bg-[#1e1f22] border transition-all flex flex-col items-center justify-center overflow-hidden ${
                  speakingNow
                    ? 'border-[#23a55a] shadow-[0_0_24px_rgba(35,165,90,0.28)]'
                    : 'border-white/10'
                }`}
              >
                {isSelf && videoOn && localVideoStream ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <AvatarWithEffects
                    src={p.avatarUrl}
                    name={p.displayName}
                    dpFilter={p.dpFilter}
                    decoration={p.avatarDecoration}
                    speaking={speakingNow}
                    size="xl"
                  />
                )}

                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                  <div className="px-2.5 py-1 rounded-lg bg-black/70 text-xs font-semibold text-white flex items-center gap-1.5">
                    <span>{p.displayName}</span>
                    {isSelf && <span className="text-[10px] text-[#80848e]">(You)</span>}
                  </div>
                  <div className="flex items-center gap-1">
                    {p.muted && (
                      <span className="w-6 h-6 rounded-md bg-[#f23f43]/90 text-white flex items-center justify-center">
                        <MicOff className="w-3.5 h-3.5" />
                      </span>
                    )}
                    {p.deafened && (
                      <span className="w-6 h-6 rounded-md bg-[#f23f43]/90 text-white flex items-center justify-center">
                        <HeadphoneOff className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Soundboard Strip */}
        <div className="bg-[#1e1f22] border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-[#b5bac1] flex items-center gap-1.5 mr-2">
              <Sparkles className="w-4 h-4 text-[#f472b6]" />
              Soundboard
            </span>
            {[
              { label: 'Airhorn', fn: () => hiscordSounds.soundboardAirhorn(soundEnabled) },
              { label: 'Victory Chime', fn: () => hiscordSounds.soundboardChime(soundEnabled) },
              { label: 'Rimshot', fn: () => hiscordSounds.soundboardRimshot(soundEnabled) },
              { label: 'Ding Bell', fn: () => hiscordSounds.soundboardBell(soundEnabled) },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={btn.fn}
                className="px-3 py-1.5 rounded-lg bg-[#2b2d31] hover:bg-[#5865f2] text-xs font-medium text-white transition-colors cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Voice Controls */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Unmute Mic' : 'Mute Mic'}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                muted ? 'bg-white text-[#1e1f22]' : 'bg-[#2b2d31] hover:bg-[#383a40] text-white'
              }`}
            >
              {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={onToggleDeafen}
              title={deafened ? 'Undeafen' : 'Deafen'}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                deafened ? 'bg-white text-[#1e1f22]' : 'bg-[#2b2d31] hover:bg-[#383a40] text-white'
              }`}
            >
              {deafened ? <HeadphoneOff className="w-5 h-5" /> : <Headphones className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={onToggleVideo}
              title={videoOn ? 'Turn Off Camera' : 'Turn On Camera'}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                videoOn ? 'bg-[#23a55a] text-white' : 'bg-[#2b2d31] hover:bg-[#383a40] text-white'
              }`}
            >
              {videoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={onDisconnect}
              title="Disconnect from Voice"
              className="px-4 h-11 rounded-full bg-[#f23f43] hover:bg-[#d82e32] text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
              <span>Disconnect</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
