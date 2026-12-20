import { useEffect, useRef } from 'react';
import { STATIC_MAP_MARKERS, type HudSnapshot } from '../game/types';

interface MiniMapProps {
  hud: HudSnapshot;
  onClick: () => void;
}

export function MiniMap({ hud, onClick }: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const size = c.width;
    const half = size / 2;
    const scale = size / 140; // world spans roughly -70..70

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#141a24';
    ctx.fillRect(0, 0, size, size);

    // Park green zone
    ctx.fillStyle = '#1f4d35';
    ctx.fillRect(half + (-52) * scale, half + 16 * scale, 36 * scale, 36 * scale);

    // Roads
    ctx.fillStyle = '#2d3544';
    ctx.fillRect(0, half - 7 * scale, size, 14 * scale);
    ctx.fillRect(half - 7 * scale, 0, 14 * scale, size);
    ctx.strokeStyle = '#2d3544';
    ctx.lineWidth = 11 * scale;
    ctx.strokeRect(half - 58 * scale, half - 58 * scale, 116 * scale, 116 * scale);

    // DD Footwear HQ highlight block
    ctx.fillStyle = '#701a3a';
    ctx.fillRect(half - 18 * scale, half - 48 * scale, 36 * scale, 24 * scale);
    ctx.strokeStyle = '#f5b942';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(half - 18 * scale, half - 48 * scale, 36 * scale, 24 * scale);

    // Metro Mall block
    ctx.fillStyle = '#9a4f3f';
    ctx.fillRect(half + 26 * scale, half - 43 * scale, 24 * scale, 18 * scale);

    // Static landmarks
    STATIC_MAP_MARKERS.forEach((m) => {
      const mx = half + m.x * scale;
      const my = half + m.z * scale;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(mx, my, 2.7, 0, Math.PI * 2);
      ctx.fill();
    });

    // Cars
    hud.cars.forEach((car) => {
      const cx = half + car.x * scale;
      const cy = half + car.z * scale;
      ctx.fillStyle = car.color;
      ctx.fillRect(cx - 2.2, cy - 2.2, 4.4, 4.4);
    });

    // Active waypoint
    if (hud.waypoint) {
      const wx = half + hud.waypoint.x * scale;
      const wy = half + hud.waypoint.z * scale;
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, wy, 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player chevron
    const px = half + hud.playerX * scale;
    const py = half + hud.playerZ * scale;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-hud.playerYaw);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 5.5);
    ctx.lineTo(-4, -3.5);
    ctx.lineTo(0, -1.5);
    ctx.lineTo(4, -3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [hud]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Open City Map"
      className="relative w-[78px] h-[78px] sm:w-[92px] sm:h-[92px] rounded-xl overflow-hidden border-2 border-[#f5b942]/70 bg-[#141a24] shadow-lg active:scale-95 transition-transform shrink-0 cursor-pointer"
    >
      <canvas ref={canvasRef} width={96} height={96} className="w-full h-full block" />
      <span className="absolute bottom-0.5 right-1 text-[9px] font-semibold text-[#fde68a] tracking-wide pointer-events-none">
        MAP
      </span>
    </button>
  );
}
