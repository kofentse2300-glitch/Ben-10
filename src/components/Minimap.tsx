import { useEffect, useRef } from 'react';
import { LANDMARKS, WORLD_RADIUS } from '../game/terrain';
import type { MinimapBlip } from '../game/types';

interface MinimapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  blips: MinimapBlip[];
  size?: number;
}

export function Minimap({ playerX, playerZ, playerYaw, blips, size = 104 }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const r = size / 2;
    const scale = (r - 8) / WORLD_RADIUS;
    const toMap = (wx: number, wz: number): [number, number] => [r + wx * scale, r + wz * scale];

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(r, r, r - 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(9, 17, 12, 0.9)';
    ctx.fill();
    ctx.clip();

    // Sonar rings & crosshair
    ctx.strokeStyle = 'rgba(124, 255, 26, 0.16)';
    ctx.lineWidth = 1;
    for (const frac of [0.35, 0.7]) {
      ctx.beginPath();
      ctx.arc(r, r, (r - 4) * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(r, size);
    ctx.moveTo(0, r);
    ctx.lineTo(size, r);
    ctx.stroke();

    // Mirror Lake
    const [lx, lz] = toMap(LANDMARKS.lake.x, LANDMARKS.lake.z);
    ctx.fillStyle = 'rgba(38, 134, 174, 0.55)';
    ctx.beginPath();
    ctx.arc(lx, lz, LANDMARKS.lake.radius * scale, 0, Math.PI * 2);
    ctx.fill();

    // Meteor Crater
    const [cx, cz] = toMap(LANDMARKS.crater.x, LANDMARKS.crater.z);
    ctx.fillStyle = 'rgba(124, 255, 26, 0.25)';
    ctx.beginPath();
    ctx.arc(cx, cz, LANDMARKS.crater.radius * scale * 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Campsite clearing
    const [mx, mz] = toMap(0, 0);
    ctx.fillStyle = 'rgba(255, 170, 64, 0.26)';
    ctx.beginPath();
    ctx.arc(mx, mz, 9 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Trails
    ctx.strokeStyle = 'rgba(196, 168, 130, 0.42)';
    ctx.lineWidth = 2;
    const drawLine = (ax: number, az: number, bx: number, bz: number) => {
      const [x1, y1] = toMap(ax, az);
      const [x2, y2] = toMap(bx, bz);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    drawLine(0, 0, LANDMARKS.crater.x, LANDMARKS.crater.z);
    drawLine(0, 0, -19, 18);
    drawLine(0, 0, -20, -27);
    drawLine(0, 0, 26, -27);

    // Dynamic blips
    for (const b of blips) {
      const [bx, bz] = toMap(b.x, b.z);
      ctx.beginPath();
      if (b.kind === 'boss') {
        ctx.fillStyle = '#ff1e2d';
        ctx.arc(bx, bz, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (b.kind === 'beacon') {
        ctx.fillStyle = '#ff3b4d';
        ctx.arc(bx, bz, 4.0, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'enemy') {
        ctx.fillStyle = '#ff922b';
        ctx.arc(bx, bz, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'pod') {
        ctx.fillStyle = '#7cff1a';
        ctx.arc(bx, bz, 4.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'core') {
        ctx.fillStyle = '#5ce1ff';
        ctx.arc(bx, bz, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'npc') {
        ctx.fillStyle = '#ffe066';
        ctx.arc(bx, bz, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player chevron
    const [px, pz] = toMap(playerX, playerZ);
    ctx.save();
    ctx.translate(px, pz);
    // In our 3D world, yaw=0 faces +Z (down on map), yaw=PI/2 faces +X (right on map)
    ctx.rotate(Math.PI - playerYaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#071009';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.2, 4.5);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-4.2, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Metallic outer bezel
    ctx.strokeStyle = '#9fb0a5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r, r, r - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#7cff1a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(r, r, r - 4.5, 0, Math.PI * 2);
    ctx.stroke();
  }, [playerX, playerZ, playerYaw, blips, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      aria-label="Park sonar minimap"
      className="block rounded-full shadow-lg"
    />
  );
}
