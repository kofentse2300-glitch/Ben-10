import { X } from 'lucide-react';
import { ALIEN_ORDER, FORMS } from '../game/aliens';
import { formatDuration } from '../game/rules';
import type { AlienId, HudSnapshot } from '../game/types';
import { AlienSilhouette, Ben10TitleLockup } from './AlienIcons';

export function TitleOverlay({
  hasSave,
  onStartStory,
  onContinue,
  onFreeRoam,
}: {
  hasSave: boolean;
  onStartStory: () => void;
  onContinue: () => void;
  onFreeRoam: () => void;
}) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
      {/* Subtle left contrast scrim keeping the right 3D park wide open */}
      <div
        className="fixed inset-y-0 left-0 w-full max-w-xl pointer-events-none"
        style={{ background: 'linear-gradient(90deg, rgba(7,12,16,0.88) 0%, rgba(7,12,16,0.58) 58%, rgba(7,12,16,0) 100%)' }}
      />

      <div className="relative z-10 mt-auto mb-auto flex max-w-md flex-col items-start gap-6">
        <Ben10TitleLockup className="w-full max-w-[360px] sm:max-w-[420px]" />

        <div className="flex w-full max-w-[290px] flex-col gap-3 pointer-events-auto">
          <button
            type="button"
            data-start="true"
            onClick={onStartStory}
            className="font-display omni-panel min-h-[52px] w-full border-2 border-white bg-[#7cff1a] px-6 py-3 text-left text-lg font-bold tracking-wider text-[#071009] uppercase shadow-xl transition-transform hover:translate-x-1 hover:bg-[#9eff54] active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
          >
            Start Story
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="font-display omni-panel min-h-[48px] w-full border-2 border-[#7cff1a] bg-[#0e1912] px-6 py-2.5 text-left text-base font-bold tracking-wider text-white uppercase transition-transform hover:translate-x-1 hover:bg-[#17291d] active:scale-95"
            >
              Continue
            </button>
          )}

          <button
            type="button"
            onClick={onFreeRoam}
            className="font-display omni-panel min-h-[48px] w-full border-2 border-[#7d9484] bg-[#0d1418] px-6 py-2.5 text-left text-sm font-bold tracking-wider text-[#e2ebe5] uppercase transition-transform hover:translate-x-1 hover:border-[#7cff1a] hover:text-[#7cff1a] active:scale-95"
          >
            Free Roam · All 10 Aliens
          </button>
        </div>
      </div>

      <p className="relative z-10 text-xs font-medium text-white/80 omni-stroke-sm">
        WASD or Joystick Move · Space Jump · F Attack · R Special · Q Omnitrix · Drag Look
      </p>
    </div>
  );
}

export function PauseModal({
  onResume,
  onRestart,
  onTitle,
}: {
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Game paused"
    >
      <div className="omni-chamfer flex w-full max-w-sm flex-col gap-3 border-2 border-[#7cff1a] bg-[#0c140f] p-6 text-white shadow-2xl">
        <h2 className="font-display text-center text-3xl font-bold tracking-wider text-[#7cff1a] uppercase">
          Paused
        </h2>
        <button
          type="button"
          onClick={onResume}
          className="font-display mt-2 min-h-[48px] bg-[#7cff1a] px-5 py-2.5 text-sm font-bold tracking-wider text-[#071009] uppercase hover:bg-[#9eff54]"
        >
          Resume
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="font-display min-h-[46px] border border-[#6e8575] bg-[#142018] px-5 py-2.5 text-sm font-bold tracking-wider text-white uppercase hover:border-[#7cff1a]"
        >
          Restart
        </button>
        <button
          type="button"
          onClick={onTitle}
          className="font-display min-h-[46px] border border-[#4a5c50] bg-[#0f1712] px-5 py-2.5 text-sm font-bold tracking-wider text-[#c5d4ca] uppercase hover:border-white hover:text-white"
        >
          Title Screen
        </button>
      </div>
    </div>
  );
}

export function EndModal({
  hud,
  onRetry,
  onFreeRoam,
  onTitle,
}: {
  hud: HudSnapshot;
  onRetry: () => void;
  onFreeRoam: () => void;
  onTitle: () => void;
}) {
  const stats = hud.endStats;
  if (!stats) return null;
  const win = stats.outcome === 'victory';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={win ? 'Victory' : 'Defeat'}
    >
      <div
        className="omni-chamfer flex w-full max-w-md flex-col gap-4 border-2 bg-[#0b130e] p-6 text-white shadow-2xl"
        style={{ borderColor: win ? '#7cff1a' : '#ff3547' }}
      >
        <div className="text-center">
          <h2
            className="font-display text-3xl font-bold tracking-wider uppercase sm:text-4xl"
            style={{ color: win ? '#7cff1a' : '#ff4d5e' }}
          >
            {win ? 'Park Saved' : 'Defeated'}
          </h2>
          <p className="mt-1 text-xs text-[#b8c9be]">
            {win
              ? 'Master Control is now unlocked. Explore freely with all 10 aliens!'
              : `Reached ${hud.chapterTitle}. Try switching aliens to counter the drones.`}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="border border-[#2b3f32] bg-[#111c15] p-2.5">
            <div className="font-display text-xl font-bold text-[#7cff1a] tabular-nums">{stats.score}</div>
            <div className="text-[10px] font-semibold text-[#a0b4a7]">SCORE · BEST {stats.bestScore}</div>
          </div>
          <div className="border border-[#2b3f32] bg-[#111c15] p-2.5">
            <div className="font-display text-xl font-bold text-white tabular-nums">
              {formatDuration(stats.elapsedSec)}
            </div>
            <div className="text-[10px] font-semibold text-[#a0b4a7]">TIME</div>
          </div>
          <div className="border border-[#2b3f32] bg-[#111c15] p-2.5">
            <div className="font-display text-xl font-bold text-white tabular-nums">
              {stats.aliensUsedCount}/10
            </div>
            <div className="text-[10px] font-semibold text-[#a0b4a7]">ALIENS USED</div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {win ? (
            <button
              type="button"
              data-start="true"
              onClick={onFreeRoam}
              className="font-display min-h-[48px] bg-[#7cff1a] px-5 py-2.5 text-sm font-bold tracking-wider text-[#071009] uppercase hover:bg-[#9eff54]"
            >
              Play Free Roam
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRetry}
              className="font-display min-h-[48px] bg-[#ff3547] px-5 py-2.5 text-sm font-bold tracking-wider text-white uppercase hover:bg-[#ff5464]"
            >
              Try Again
            </button>
          )}
          <button
            type="button"
            onClick={onRetry}
            className="font-display min-h-[44px] border border-[#6e8575] bg-[#142018] px-5 py-2 text-xs font-bold tracking-wider text-white uppercase hover:border-[#7cff1a]"
          >
            {win ? 'Replay Story' : 'Restart Story'}
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="font-display min-h-[42px] text-xs font-bold tracking-wider text-[#a9bcb0] uppercase hover:text-white"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}

export function AlienCodexModal({
  hasOmnitrix,
  activeForm,
  onTransform,
  onClose,
}: {
  hasOmnitrix: boolean;
  activeForm: string;
  onTransform: (id: AlienId) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 sm:p-6 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Original 10 Aliens Roster"
    >
      <div className="omni-chamfer flex max-h-[88vh] w-full max-w-3xl flex-col border-2 border-[#7cff1a] bg-[#0b130e] p-4 text-white shadow-2xl sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-[#25372b] pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#7cff1a]">
              Original 10 Aliens
            </h2>
            <p className="text-xs text-[#a9bcb0]">
              {hasOmnitrix ? 'Tap any alien to transform immediately.' : 'Find the Omnitrix pod in the crater to unlock transformations.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close roster"
            className="flex h-10 w-10 items-center justify-center border border-[#6e8575] bg-[#142018] text-white hover:border-[#7cff1a]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
          {ALIEN_ORDER.map((id) => {
            const f = FORMS[id];
            const isActive = activeForm === id;
            return (
              <button
                key={id}
                type="button"
                disabled={!hasOmnitrix}
                onClick={() => {
                  onClose();
                  onTransform(id);
                }}
                className={`flex items-center gap-3 border p-2.5 text-left transition-colors ${
                  isActive
                    ? 'border-[#7cff1a] bg-[#182c1e]'
                    : hasOmnitrix
                      ? 'border-[#2c4033] bg-[#101a13] hover:border-[#7cff1a]'
                      : 'cursor-not-allowed border-[#222d26] bg-[#0e1511] opacity-70'
                }`}
              >
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: f.accentHex }}
                >
                  <AlienSilhouette id={id} className="h-8 w-8" fill="#071009" accent="#ffffff" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display truncate text-sm font-bold text-white">{f.name}</span>
                    <span className="font-display text-[10px] font-bold text-[#7cff1a] tabular-nums">[{f.hotkey}]</span>
                  </div>
                  <div className="text-[11px] text-[#a9bcb0]">
                    {f.species} · {f.role}
                  </div>
                  <div className="truncate text-[10px] text-[#84998b]">
                    {f.primaryName} / {f.specialName}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
