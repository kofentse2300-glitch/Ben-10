import { useEffect, useRef, useState } from 'react';
import { BookOpen, Pause, Volume2, VolumeX } from 'lucide-react';
import { FORMS } from '../game/aliens';
import type { HudSnapshot } from '../game/types';
import { AlienSilhouette, OmnitrixSymbol } from './AlienIcons';
import { Minimap } from './Minimap';

interface GameHUDProps {
  hud: HudSnapshot;
  onJoystick: (x: number, y: number) => void;
  onPrimary: () => void;
  onSpecial: () => void;
  onJump: (held: boolean) => void;
  onDash: () => void;
  onInteract: () => void;
  onOpenDial: () => void;
  onOpenCodex: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

function VirtualJoystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number>(-1);
  const maxR = 36;

  const updateKnob = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    onMove(dx / maxR, dy / maxR);
  };

  const reset = () => {
    pointerIdRef.current = -1;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    onMove(0, 0);
  };

  return (
    <div
      ref={baseRef}
      aria-label="Movement joystick"
      onPointerDown={(e) => {
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateKnob(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (e.pointerId === pointerIdRef.current) updateKnob(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (e.pointerId === pointerIdRef.current) reset();
      }}
      onPointerCancel={reset}
      className="relative flex h-[104px] w-[104px] touch-none items-center justify-center rounded-full border-2 border-[#7cff1a]/55 bg-[#0a130d]/72 shadow-lg pointer-events-auto"
    >
      <div className="h-12 w-12 rounded-full border border-[#7cff1a]/25" />
      <div
        ref={knobRef}
        className="absolute h-11 w-11 rounded-full border-2 border-[#d4e0d8] bg-[#7cff1a]/88 shadow-md"
      />
    </div>
  );
}

export function GameHUD({
  hud,
  onJoystick,
  onPrimary,
  onSpecial,
  onJump,
  onDash,
  onInteract,
  onOpenDial,
  onOpenCodex,
  onToggleMute,
  onPause,
}: GameHUDProps) {
  const def = FORMS[hud.activeForm];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const [ghostHp, setGhostHp] = useState(hpPct);
  const [flashKey, setFlashKey] = useState(0);
  const [isTouchLayout, setIsTouchLayout] = useState(false);

  useEffect(() => {
    const check = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      setIsTouchLayout(coarse || window.innerWidth < 1024);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => setGhostHp(hpPct), 240);
    return () => clearTimeout(id);
  }, [hpPct]);

  useEffect(() => {
    if (hud.transformFlashSeq > 0) setFlashKey(hud.transformFlashSeq);
  }, [hud.transformFlashSeq]);

  const hideGameplayControls = hud.cutsceneActive || hud.dialogue !== null || hud.dialOpen || hud.codexOpen;
  const watchColor = hud.omniRecharging ? '#ff3547' : hud.omniWarning ? '#ff9f1c' : '#7cff1a';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none">
      {/* Low HP subtle crimson edge vignette */}
      {hpPct <= 30 && hud.mode === 'playing' && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{ boxShadow: 'inset 0 0 90px rgba(255, 30, 50, 0.55)' }}
        />
      )}

      {/* Iconic Transformation Emerald/Red Burst Flash */}
      {flashKey > 0 && (
        <div key={flashKey} className="fixed inset-0 z-50 pointer-events-none">
          <div
            className="animate-omni-flash absolute inset-0"
            style={{ backgroundColor: hud.transformFlashColor }}
          />
          <div className="animate-omni-ring absolute left-1/2 top-1/2 flex flex-col items-center justify-center">
            <OmnitrixSymbol className="h-44 w-44" color={hud.transformFlashColor} />
          </div>
          {hud.transformBannerName && (
            <div className="animate-omni-flash absolute inset-x-0 top-[20%] text-center">
              <span className="font-display omni-stroke text-3xl font-bold italic tracking-wider text-white sm:text-5xl">
                {hud.transformBannerName}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Damage Flash */}
      {hud.damageFlashSeq > 0 && (
        <div
          key={`dmg-${hud.damageFlashSeq}`}
          className="animate-omni-flash fixed inset-0 z-10 pointer-events-none"
          style={{ backgroundColor: 'rgba(255, 35, 55, 0.35)' }}
        />
      )}

      {!hideGameplayControls && (
        <>
          {/* TOP-LEFT: Ben 10 Omnitrix Medallion + HP & Charge Bars */}
          <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5 sm:left-4 sm:top-4 sm:gap-2.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenDial();
              }}
              aria-label="Open Omnitrix dial"
              className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[3px] border-[#c4d0c8] bg-[#0b130e] shadow-lg pointer-events-auto sm:h-16 sm:w-16 ${
                hud.omniWarning ? 'animate-omni-warn' : ''
              }`}
            >
              <div
                className="flex h-9 w-9 items-center justify-center rounded-full sm:h-12 sm:w-12"
                style={{ backgroundColor: hud.hasOmnitrix ? watchColor : '#3a4a40' }}
              >
                <AlienSilhouette id={hud.activeForm} className="h-7 w-7 sm:h-9 sm:w-9" fill="#071009" accent="#ffffff" />
              </div>
            </button>

            <div className="min-w-[132px] max-w-[154px] border-2 border-[#607868] bg-[#0a120d]/92 px-2.5 py-1.5 shadow-lg sm:min-w-[218px] sm:max-w-none sm:px-3.5 sm:py-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display truncate text-sm font-bold tracking-wide text-white sm:text-base">
                  {def.name}
                </span>
                <span className="font-display text-xs font-bold text-[#7cff1a] tabular-nums">
                  {hud.score}
                </span>
              </div>

              {/* Health bar with delayed trailing damage ghost */}
              <div className="mt-1 flex items-center gap-1.5">
                <span className="font-display w-5 text-[10px] font-bold text-[#a9bcb0]">HP</span>
                <div className="relative h-2.5 flex-1 overflow-hidden bg-[#1a241e]">
                  <div
                    className="absolute inset-y-0 left-0 bg-white/80 transition-[width] duration-300"
                    style={{ width: `${ghostHp}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0"
                    style={{
                      width: `${hpPct}%`,
                      backgroundColor: hpPct > 35 ? '#7cff1a' : '#ff3547',
                    }}
                  />
                </div>
                <span className="font-display w-7 text-right text-[10px] font-bold text-white tabular-nums">
                  {hud.hp}
                </span>
              </div>

              {/* Omnitrix energy meter */}
              {hud.hasOmnitrix && (
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="font-display w-5 text-[10px] font-bold text-[#a9bcb0]">OM</span>
                  <div className="relative h-2 flex-1 overflow-hidden bg-[#1a241e]">
                    <div
                      className="h-full"
                      style={{
                        width: `${hud.omniCharge}%`,
                        backgroundColor: hud.masterControl ? '#38bdf8' : watchColor,
                      }}
                    />
                  </div>
                  <span className="font-display w-7 text-right text-[10px] font-bold text-[#c7d6cc] tabular-nums">
                    {hud.masterControl ? 'MAX' : `${hud.omniCharge}%`}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* TOP-CENTER: Compact Objective Strip + Boss HP Bar */}
          <div className="absolute inset-x-0 top-3 hidden flex-col items-center gap-2 px-64 pointer-events-none lg:flex">
            <div className="omni-panel border border-[#56705e] bg-[#0a120d]/90 px-5 py-1.5 text-center shadow-md">
              <div className="font-display text-[11px] font-bold tracking-wider text-[#7cff1a]">
                {hud.chapterTitle}
              </div>
              <div className="text-xs font-medium text-[#edf3ef]">
                {hud.objectiveText}
                {hud.objectiveDistance !== null && (
                  <span className="font-display ml-2 font-bold text-[#7cff1a] tabular-nums">
                    {hud.objectiveDistance}m
                  </span>
                )}
              </div>
            </div>

            {hud.boss && (
              <div className="w-full max-w-md border-2 border-[#ff3547] bg-[#14090b]/94 px-4 py-2 shadow-xl">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="font-display tracking-wider text-[#ff5c6c]">{hud.boss.name}</span>
                  <span className="font-display text-white tabular-nums">
                    {hud.boss.hp} / {hud.boss.maxHp}
                  </span>
                </div>
                <div className="mt-1 h-3 w-full bg-[#2e1216]">
                  <div
                    className="h-full bg-[#ff2a3c]"
                    style={{ width: `${(hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Compact mobile objective bar below top row */}
          <div className="absolute inset-x-2.5 top-[84px] flex flex-col items-start gap-1.5 lg:hidden">
            <div className="max-w-[60vw] border border-[#56705e] bg-[#0a120d]/88 px-2.5 py-1 text-[10.5px] leading-tight font-medium text-[#edf3ef]">
              <span className="font-display mr-1.5 font-bold text-[#7cff1a]">
                {hud.objectiveDistance !== null ? `${hud.objectiveDistance}m` : 'GOAL'}
              </span>
              {hud.objectiveText}
            </div>
            {hud.boss && (
              <div className="w-full border border-[#ff3547] bg-[#14090b]/92 px-2.5 py-1">
                <div className="flex justify-between text-[10px] font-bold">
                  <span className="font-display text-[#ff5c6c]">{hud.boss.name}</span>
                  <span className="font-display text-white tabular-nums">{hud.boss.hp}</span>
                </div>
                <div className="mt-0.5 h-2 w-full bg-[#2e1216]">
                  <div
                    className="h-full bg-[#ff2a3c]"
                    style={{ width: `${(hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* TOP-RIGHT: Utility Square Buttons + Sonar Minimap */}
          <div className="absolute right-2.5 top-2.5 flex flex-col items-end gap-2 sm:right-4 sm:top-4">
            <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenCodex();
                }}
                aria-label="Alien roster"
                className="flex h-10 w-10 items-center justify-center border border-[#6e8575] bg-[#0b130e]/92 text-white hover:border-[#7cff1a] hover:text-[#7cff1a]"
              >
                <BookOpen className="h-4 w-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-10 w-10 items-center justify-center border border-[#6e8575] bg-[#0b130e]/92 text-white hover:border-[#7cff1a] hover:text-[#7cff1a]"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                aria-label="Pause game"
                className="flex h-10 w-10 items-center justify-center border border-[#6e8575] bg-[#0b130e]/92 text-white hover:border-[#7cff1a] hover:text-[#7cff1a]"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
            <Minimap
              playerX={hud.playerX}
              playerZ={hud.playerZ}
              playerYaw={hud.playerYaw}
              blips={hud.minimapBlips}
              size={isTouchLayout ? 84 : 108}
            />
          </div>

          {/* Contextual Toast Notification */}
          {hud.toastText && (
            <div className="fixed inset-x-0 top-[150px] flex justify-center px-4 lg:top-[82px]">
              <div className="font-display border border-[#7cff1a] bg-[#0a140d]/92 px-4 py-1.5 text-center text-xs font-bold tracking-wide text-[#e8ffe0] shadow-lg sm:text-sm">
                {hud.toastText}
              </div>
            </div>
          )}

          {/* Contextual Interact Prompt (Pod / NPC) */}
          {hud.interactPrompt && (
            <div className="fixed inset-x-0 bottom-[150px] flex justify-center px-4 sm:bottom-[120px]">
              <button
                type="button"
                onClick={onInteract}
                className="font-display omni-panel flex min-h-[46px] items-center gap-2 border-2 border-white bg-[#7cff1a] px-6 py-2 text-sm font-bold text-[#071009] shadow-xl hover:bg-[#9eff54] active:scale-95 pointer-events-auto"
              >
                <span>[{hud.interactPrompt.keyHint}]</span>
                <span>{hud.interactPrompt.label}</span>
              </button>
            </div>
          )}

          {/* BOTTOM-LEFT: Mobile Virtual Joystick (or compact desktop key strip) */}
          {isTouchLayout ? (
            <div className="absolute bottom-3.5 left-2.5">
              <VirtualJoystick onMove={onJoystick} />
            </div>
          ) : (
            <div className="absolute bottom-3.5 left-4 text-[11px] font-medium text-white/75 omni-stroke-sm">
              WASD Move · Drag Look · Space {def.canFly ? 'Fly' : 'Jump'} · Shift Dash · 1–0 Quick Alien · Q Dial · P Pause
            </div>
          )}

          {/* BOTTOM-RIGHT: Ergonomic Thumb-Arc Action Buttons + Omnitrix Trigger */}
          <div className="absolute bottom-3.5 right-2.5 flex items-end gap-1.5 sm:bottom-5 sm:right-5 sm:gap-2.5 pointer-events-auto">
            {/* Secondary column: Dash + Jump/Fly */}
            <div className="flex flex-col items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                tabIndex={-1}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onDash();
                }}
                aria-label="Dash"
                className="relative flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 border-[#9fb0a5] bg-[#0c150f]/92 text-[10px] font-bold text-white active:scale-90 sm:h-13 sm:w-13"
              >
                <span className="font-display leading-none">DASH</span>
                <span className="hidden text-[9px] text-[#9fb0a5] sm:inline">SHFT</span>
                {hud.dashCd > 0 && (
                  <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/72 font-display text-xs text-white tabular-nums">
                    {hud.dashCd.toFixed(1)}
                  </span>
                )}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onJump(true);
                }}
                onPointerUp={() => onJump(false)}
                onPointerCancel={() => onJump(false)}
                onPointerLeave={() => onJump(false)}
                aria-label={def.canFly ? 'Fly' : 'Jump'}
                className="flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 border-[#9fb0a5] bg-[#0c150f]/92 text-[10px] font-bold text-white active:scale-90 sm:h-14 sm:w-14"
              >
                <span className="font-display leading-none">{def.canFly ? 'FLY' : 'JUMP'}</span>
                <span className="hidden text-[9px] text-[#9fb0a5] sm:inline">SPC</span>
              </button>
            </div>

            {/* Primary column: Special + Big Attack */}
            <div className="flex flex-col items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                tabIndex={-1}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onSpecial();
                }}
                aria-label={def.specialName}
                className="relative flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 bg-[#0c150f]/92 text-[10px] font-bold text-white active:scale-90 sm:h-15 sm:w-15"
                style={{ borderColor: def.accentHex }}
              >
                <span className="font-display leading-none" style={{ color: def.accentHex }}>
                  SPEC
                </span>
                <span className="hidden text-[9px] text-[#c4d0c8] sm:inline">R</span>
                {hud.specialCd > 0 && (
                  <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/75 font-display text-xs text-white tabular-nums">
                    {hud.specialCd.toFixed(1)}
                  </span>
                )}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onPrimary();
                }}
                aria-label={def.primaryName}
                className="relative flex h-[62px] w-[62px] flex-col items-center justify-center rounded-full border-[3px] border-white bg-[#7cff1a] text-[#071009] shadow-xl active:scale-90 sm:h-[74px] sm:w-[74px]"
              >
                <span className="font-display text-xs font-bold leading-none sm:text-sm">ATK</span>
                <span className="mt-0.5 hidden text-[9px] font-bold sm:inline">F</span>
              </button>
            </div>

            {/* Signature Omnitrix Dial Button */}
            {hud.hasOmnitrix && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenDial();
                }}
                aria-label="Open Omnitrix selector"
                className={`flex h-14 w-14 flex-col items-center justify-center rounded-full border-[3px] border-[#c4d0c8] bg-[#0b120d] shadow-xl active:scale-90 sm:h-18 sm:w-18 ${
                  hud.omniWarning ? 'animate-omni-warn' : ''
                }`}
              >
                <OmnitrixSymbol className="h-10 w-10 sm:h-14 sm:w-14" color={watchColor} />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
