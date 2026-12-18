import type { DialogueLine } from '../game/types';
import { SpeakerPortrait } from './AlienIcons';

interface StoryOverlayProps {
  cutsceneActive: boolean;
  cutsceneTitle: string;
  cutsceneCaption: { speaker: string; text: string } | null;
  dialogue: DialogueLine | null;
  dialogueIndex: number;
  dialogueTotal: number;
  onSkipCutscene: () => void;
  onAdvanceDialogue: () => void;
  onSkipDialogue: () => void;
}

export function StoryOverlay({
  cutsceneActive,
  cutsceneTitle,
  cutsceneCaption,
  dialogue,
  dialogueIndex,
  dialogueTotal,
  onSkipCutscene,
  onAdvanceDialogue,
  onSkipDialogue,
}: StoryOverlayProps) {
  if (cutsceneActive) {
    return (
      <div className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-none">
        {/* Top cinematic letterbox bar */}
        <div className="flex h-[11vh] min-h-[60px] items-center justify-between bg-[#050806] px-5 sm:px-8 pointer-events-auto">
          <div className="font-display text-xs font-bold tracking-[0.22em] text-[#7cff1a] sm:text-sm">
            {cutsceneTitle}
          </div>
          <button
            type="button"
            onClick={onSkipCutscene}
            className="font-display min-h-[40px] border border-[#6c8273] bg-[#121c15] px-4 py-1.5 text-xs font-bold tracking-wider text-white uppercase hover:border-[#7cff1a] hover:text-[#7cff1a]"
          >
            Skip
          </button>
        </div>

        {/* Bottom cinematic letterbox bar with caption */}
        <div className="flex h-[15vh] min-h-[82px] items-center justify-center bg-[#050806] px-5 text-center">
          {cutsceneCaption && (
            <p className="max-w-2xl text-sm leading-snug text-[#f2f6f3] sm:text-base">
              <span className="font-display mr-2 font-bold text-[#7cff1a]">{cutsceneCaption.speaker}:</span>
              {cutsceneCaption.text}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!dialogue) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center p-3 pb-5 sm:p-6 pointer-events-none">
      <div className="omni-chamfer flex w-full max-w-2xl items-stretch gap-3 border-2 border-[#7cff1a] bg-[#0b130e] p-3 text-white shadow-2xl sm:gap-4 sm:p-4 pointer-events-auto">
        <div className="h-16 w-16 shrink-0 overflow-hidden border-2 border-[#9fb0a5] bg-[#0e1a12] sm:h-20 sm:w-20">
          <SpeakerPortrait speaker={dialogue.speaker} className="h-full w-full" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold tracking-wide text-[#7cff1a] sm:text-base">
                {dialogue.name}
              </span>
              <span className="font-display text-[11px] font-semibold text-[#95a89b] tabular-nums">
                {dialogueIndex + 1} / {dialogueTotal}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#eef3ef] sm:text-sm">{dialogue.text}</p>
          </div>
          <div className="flex items-center justify-end gap-2">
            {dialogueTotal > 1 && (
              <button
                type="button"
                onClick={onSkipDialogue}
                className="font-display min-h-[38px] px-3 py-1 text-xs font-bold text-[#a6b8ac] hover:text-white"
              >
                Skip All
              </button>
            )}
            <button
              type="button"
              onClick={onAdvanceDialogue}
              className="font-display min-h-[40px] bg-[#7cff1a] px-5 py-1.5 text-xs font-bold tracking-wider text-[#071009] uppercase hover:bg-[#9eff54]"
            >
              {dialogueIndex + 1 >= dialogueTotal ? 'Continue' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
