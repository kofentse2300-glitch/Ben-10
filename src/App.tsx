import { useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { OmnitrixDial } from './components/OmnitrixDial';
import { StoryOverlay } from './components/StoryOverlay';
import { AlienCodexModal, EndModal, PauseModal, TitleOverlay } from './components/TitleAndModals';
import { Ben10Engine } from './game/engine';
import type { HudSnapshot } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Ben10Engine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new Ben10Engine(el, (snap) => setHud(snap));
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const eng = () => engineRef.current;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0b1116]">
      {/* Isolated WebGL mount container — never re-rendered by HUD updates */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {hud?.mode === 'title' && (
        <TitleOverlay
          hasSave={hud.hasSave}
          onStartStory={() => eng()?.startNewStory(false)}
          onContinue={() => eng()?.continueStory()}
          onFreeRoam={() => eng()?.startFreeRoam()}
        />
      )}

      {hud && hud.mode !== 'title' && (
        <GameHUD
          hud={hud}
          onJoystick={(x, y) => eng()?.setJoystick(x, y)}
          onPrimary={() => eng()?.triggerPrimary()}
          onSpecial={() => eng()?.triggerSpecial()}
          onJump={(held) => eng()?.setHoldJump(held)}
          onDash={() => eng()?.triggerDash()}
          onInteract={() => eng()?.triggerInteract()}
          onOpenDial={() => eng()?.toggleDial()}
          onOpenCodex={() => eng()?.setCodexOpen(true)}
          onToggleMute={() => eng()?.toggleMute()}
          onPause={() => eng()?.pause()}
        />
      )}

      {hud && hud.mode === 'playing' && (
        <StoryOverlay
          cutsceneActive={hud.cutsceneActive}
          cutsceneTitle={hud.cutsceneTitle}
          cutsceneCaption={hud.cutsceneCaption}
          dialogue={hud.dialogue}
          dialogueIndex={hud.dialogueIndex}
          dialogueTotal={hud.dialogueTotal}
          onSkipCutscene={() => eng()?.skipCutscene()}
          onAdvanceDialogue={() => eng()?.advanceDialogue()}
          onSkipDialogue={() => eng()?.skipDialogue()}
        />
      )}

      {hud && hud.mode === 'playing' && hud.dialOpen && (
        <OmnitrixDial
          selected={hud.selectedDialAlien}
          activeForm={hud.activeForm}
          recharging={hud.omniRecharging}
          masterControl={hud.masterControl}
          charge={hud.omniCharge}
          onSelect={(id) => eng()?.selectDialAlien(id)}
          onCycle={(d) => eng()?.cycleDial(d)}
          onTransform={(id) => eng()?.transformTo(id)}
          onRevert={() => eng()?.revertToBen(false)}
          onClose={() => eng()?.setDialOpen(false)}
        />
      )}

      {hud && hud.codexOpen && (
        <AlienCodexModal
          hasOmnitrix={hud.hasOmnitrix}
          activeForm={hud.activeForm}
          onTransform={(id) => eng()?.transformTo(id)}
          onClose={() => eng()?.setCodexOpen(false)}
        />
      )}

      {hud?.mode === 'paused' && (
        <PauseModal
          onResume={() => eng()?.resume()}
          onRestart={() => eng()?.restartCurrent()}
          onTitle={() => eng()?.returnToTitle()}
        />
      )}

      {hud && (hud.mode === 'victory' || hud.mode === 'defeat') && (
        <EndModal
          hud={hud}
          onRetry={() => eng()?.restartCurrent()}
          onFreeRoam={() => eng()?.startFreeRoam()}
          onTitle={() => eng()?.returnToTitle()}
        />
      )}
    </main>
  );
}
