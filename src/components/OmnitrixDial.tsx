import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { ALIEN_ORDER, FORMS } from '../game/aliens';
import type { AlienId, FormId } from '../game/types';
import { AlienSilhouette } from './AlienIcons';

interface OmnitrixDialProps {
  selected: AlienId;
  activeForm: FormId;
  recharging: boolean;
  masterControl: boolean;
  charge: number;
  onSelect: (id: AlienId) => void;
  onCycle: (delta: number) => void;
  onTransform: (id: AlienId) => void;
  onRevert: () => void;
  onClose: () => void;
}

export function OmnitrixDial({
  selected,
  activeForm,
  recharging,
  masterControl,
  charge,
  onSelect,
  onCycle,
  onTransform,
  onRevert,
  onClose,
}: OmnitrixDialProps) {
  const def = FORMS[selected];
  const ready = masterControl || (!recharging && charge >= 10);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/82 p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Omnitrix Alien Selector"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close Omnitrix"
        className="fixed right-4 top-4 z-50 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#9fb0a5] bg-[#101812] text-white shadow-lg hover:border-[#7cff1a] hover:text-[#7cff1a] focus-visible:outline-2 focus-visible:outline-[#7cff1a]"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="relative flex w-full max-w-2xl flex-col items-center gap-4 pt-6 md:flex-row md:justify-center md:gap-8 md:pt-0">
        {/* Classic Circular Omnitrix Faceplate */}
        <div className="relative h-[268px] w-[268px] shrink-0 sm:h-[328px] sm:w-[328px]">
          {/* Outer metallic gunmetal bezel */}
          <div className="absolute inset-0 rounded-full border-[6px] border-[#b7c5bc] bg-[#101712] shadow-[0_0_50px_rgba(124,255,26,0.28)]" />
          <div className="absolute inset-3 rounded-full border-2 border-[#394c3f] bg-[#090f0b]" />

          {/* 10 radial clickable alien buttons around the ring */}
          {ALIEN_ORDER.map((id, i) => {
            const angle = (i / ALIEN_ORDER.length) * Math.PI * 2 - Math.PI / 2;
            const radiusPct = 38.5;
            const left = 50 + Math.cos(angle) * radiusPct;
            const top = 50 + Math.sin(angle) * radiusPct;
            const isSel = id === selected;
            const isActive = id === activeForm;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                aria-label={`Select ${FORMS[id].name}`}
                aria-pressed={isSel}
                style={{ left: `${left}%`, top: `${top}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full border-2 transition-transform focus-visible:outline-2 focus-visible:outline-white sm:h-13 sm:w-13 ${
                  isSel
                    ? 'z-10 scale-115 border-white bg-[#7cff1a] shadow-[0_0_16px_rgba(124,255,26,0.9)]'
                    : isActive
                      ? 'border-[#7cff1a] bg-[#213825]'
                      : 'border-[#4a5d50] bg-[#141e17] hover:scale-105 hover:border-[#7cff1a]'
                }`}
              >
                <AlienSilhouette
                  id={id}
                  className="h-8 w-8"
                  fill={isSel ? '#071009' : '#c6d8ca'}
                  accent={isSel ? '#ffffff' : FORMS[id].accentHex}
                />
              </button>
            );
          })}

          {/* Center Iconic Hourglass Slam Button */}
          <button
            type="button"
            disabled={!ready}
            onClick={() => onTransform(selected)}
            aria-label={`Transform into ${def.name}`}
            className={`group absolute left-1/2 top-1/2 flex h-[126px] w-[126px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-4 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white sm:h-[144px] sm:w-[144px] ${
              ready
                ? 'border-[#d6e2da] bg-[#0a100b] hover:scale-105'
                : 'cursor-not-allowed border-[#6e343a] bg-[#1a0d0f]'
            }`}
          >
            {/* Glowing diamond core */}
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <polygon
                points="50,8 90,50 50,92 10,50"
                fill={ready ? '#7cff1a' : '#ff3547'}
                stroke="#ffffff"
                strokeWidth="3"
              />
            </svg>
            <AlienSilhouette
              id={selected}
              className="relative z-10 h-16 w-16 sm:h-18 sm:w-18"
              fill="#071009"
              accent="#ffffff"
            />
          </button>

          {/* Left / Right twist dial buttons */}
          <button
            type="button"
            onClick={() => onCycle(-1)}
            aria-label="Previous alien"
            className="absolute -left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#9fb0a5] bg-[#101812] text-white hover:border-[#7cff1a] hover:text-[#7cff1a]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => onCycle(1)}
            aria-label="Next alien"
            className="absolute -right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#9fb0a5] bg-[#101812] text-white hover:border-[#7cff1a] hover:text-[#7cff1a]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Selected Alien Spec Readout */}
        <div className="omni-chamfer w-full max-w-[300px] border-2 border-[#5a7362] bg-[#0d1510] p-4 text-left text-white shadow-2xl">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#7cff1a]">{def.name}</h2>
            <span className="font-display text-xs font-bold text-[#9fb0a5] tabular-nums">[{def.hotkey}]</span>
          </div>
          <p className="text-xs text-[#b7c8bc]">
            {def.species} · {def.role}
          </p>

          {/* Compact 3-bar stats */}
          <div className="mt-3 space-y-1.5 text-[11px] font-semibold">
            {(
              [
                ['Power', def.powerRating],
                ['Speed', def.speedRating],
                ['Defense', def.defenseRating],
              ] as const
            ).map(([label, val]) => (
              <div key={label} className="flex items-center gap-2">
                <span className="w-14 text-[#b7c8bc]">{label}</span>
                <div className="h-2 flex-1 bg-[#1b2920]">
                  <div
                    className="h-full"
                    style={{ width: `${val * 10}%`, backgroundColor: def.accentHex }}
                  />
                </div>
                <span className="w-4 text-right text-white tabular-nums">{val}</span>
              </div>
            ))}
          </div>

          {/* Abilities */}
          <div className="mt-3 space-y-2 border-t border-[#26382c] pt-2.5 text-xs">
            <div>
              <div className="font-display font-bold text-white">{def.primaryName}</div>
              <p className="text-[11px] leading-snug text-[#a9bcb0]">{def.primaryDesc}</p>
            </div>
            <div>
              <div className="font-display font-bold text-[#7cff1a]">{def.specialName}</div>
              <p className="text-[11px] leading-snug text-[#a9bcb0]">{def.specialDesc}</p>
            </div>
          </div>

          <div className="mt-3.5 flex gap-2">
            <button
              type="button"
              disabled={!ready}
              onClick={() => onTransform(selected)}
              className={`font-display flex-1 px-4 py-2.5 text-sm font-bold tracking-wider uppercase transition-transform active:scale-95 ${
                ready
                  ? 'bg-[#7cff1a] text-[#071009] hover:bg-[#99ff4d]'
                  : 'cursor-not-allowed bg-[#3d1c20] text-[#ffb3ba]'
              }`}
            >
              {ready ? 'Transform' : 'Recharging'}
            </button>
            {activeForm !== 'ben' && (
              <button
                type="button"
                onClick={onRevert}
                className="font-display border border-[#6e8575] bg-[#16221a] px-3 py-2.5 text-xs font-bold text-white hover:border-white"
              >
                Human
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
