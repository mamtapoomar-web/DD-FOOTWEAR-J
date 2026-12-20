import { useRef, useState } from 'react';
import {
  ArrowUp,
  Car,
  ChevronLeft,
  ChevronRight,
  Footprints,
  Hand,
  LogOut,
  Smartphone,
  Volume2,
  Zap,
} from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface TouchControlsProps {
  hud: HudSnapshot;
  onJoystick: (x: number, y: number) => void;
  onDriveControl: (control: 'gas' | 'brake' | 'left' | 'right', active: boolean) => void;
  onJump: () => void;
  onToggleRun: () => void;
  onToggleCar: () => void;
  onInteract: () => void;
  onOpenPhone: () => void;
  onHorn: () => void;
}

export function TouchControls({
  hud,
  onJoystick,
  onDriveControl,
  onJump,
  onToggleRun,
  onToggleCar,
  onInteract,
  onOpenPhone,
  onHorn,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onJoystick(dx / maxRadius, -dy / maxRadius);
  };

  const handlePadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handlePadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handlePadUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  const bindHold = (control: 'gas' | 'brake' | 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      onDriveControl(control, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.stopPropagation();
      onDriveControl(control, false);
    },
    onPointerCancel: (e: React.PointerEvent) => {
      e.stopPropagation();
      onDriveControl(control, false);
    },
  });

  if (hud.inCar) {
    return (
      <>
        {/* Bottom-Left: Steering controls */}
        <div className="absolute bottom-4 left-4 z-20 flex items-end gap-3 pointer-events-auto">
          <button
            type="button"
            aria-label="Steer Left"
            {...bindHold('left')}
            className="w-16 h-16 rounded-2xl bg-[#12161f]/80 border border-white/25 text-white flex items-center justify-center active:bg-[#f5b942] active:text-[#12161f] transition-colors cursor-pointer touch-none"
          >
            <ChevronLeft className="w-9 h-9" />
          </button>
          <button
            type="button"
            aria-label="Steer Right"
            {...bindHold('right')}
            className="w-16 h-16 rounded-2xl bg-[#12161f]/80 border border-white/25 text-white flex items-center justify-center active:bg-[#f5b942] active:text-[#12161f] transition-colors cursor-pointer touch-none"
          >
            <ChevronRight className="w-9 h-9" />
          </button>
        </div>

        {/* Bottom-Center: Digital Speedometer */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center gap-4 px-5 py-2 rounded-xl bg-[#0e121a]/82 border border-white/15">
          <div className="flex flex-col items-center">
            <span className="font-mono-num text-2xl sm:text-3xl font-bold leading-none text-[#fde68a]">
              {hud.speedKmh}
            </span>
            <span className="text-[10px] text-white/65 tracking-wider">KM/H</span>
          </div>
          <div className="h-7 w-px bg-white/20" />
          <div className="text-xs font-medium text-white/90 whitespace-nowrap">{hud.carName}</div>
        </div>

        {/* Bottom-Right: Brake, Gas, Exit, Horn, Phone */}
        <div className="absolute bottom-4 right-4 z-20 flex flex-col items-end gap-2.5 pointer-events-auto">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenPhone}
              aria-label="Open Phone"
              className="w-12 h-12 rounded-xl bg-[#12161f]/80 border border-white/20 text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <Smartphone className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onHorn}
              aria-label="Car Horn"
              className="w-12 h-12 rounded-xl bg-[#12161f]/80 border border-white/20 text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <Volume2 className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onToggleCar}
              aria-label="Exit Car"
              className="h-12 px-4 rounded-xl bg-[#991b1b]/90 border border-white/25 text-white text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              Exit
            </button>
          </div>
          <div className="flex items-end gap-3">
            <button
              type="button"
              aria-label="Brake or Reverse"
              {...bindHold('brake')}
              className="w-16 h-16 rounded-2xl bg-[#7f1d1d]/85 border border-red-300/40 text-white text-xs font-bold flex items-center justify-center active:bg-red-500 transition-colors cursor-pointer touch-none"
            >
              BRAKE
            </button>
            <button
              type="button"
              aria-label="Accelerate"
              {...bindHold('gas')}
              className="w-20 h-20 rounded-2xl bg-[#14532d]/90 border border-emerald-300/45 text-white text-xs font-bold flex flex-col items-center justify-center gap-0.5 active:bg-emerald-500 transition-colors cursor-pointer touch-none"
            >
              <ArrowUp className="w-6 h-6" />
              GAS
            </button>
          </div>
        </div>
      </>
    );
  }

  // On-foot mobile controls
  const nearCar = hud.prompt?.kind === 'car';

  return (
    <>
      {/* Bottom-Left: Virtual Movement Joystick */}
      <div className="absolute bottom-5 left-5 z-20 pointer-events-auto touch-none">
        <div
          ref={padRef}
          onPointerDown={handlePadDown}
          onPointerMove={handlePadMove}
          onPointerUp={handlePadUp}
          onPointerCancel={handlePadUp}
          className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#12161f]/62 border-2 border-white/25 flex items-center justify-center cursor-grab active:cursor-grabbing"
          aria-label="Movement Joystick"
        >
          <div className="w-2 h-2 rounded-full bg-white/30" />
          <div
            style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
            className="absolute w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#f5b942] border-2 border-white/85 shadow-lg pointer-events-none"
          />
        </div>
      </div>

      {/* Bottom-Right: Thumb Action Arc (Phone, Interact/Sit, Car, Run, Jump) */}
      <div className="absolute bottom-5 right-5 z-20 flex flex-col items-end gap-2.5 pointer-events-auto">
        <div className="flex items-center gap-2.5">
          {hud.prompt && (
            <button
              type="button"
              onClick={onInteract}
              className="h-12 px-4 rounded-xl bg-[#be185d]/92 border border-white/30 text-white text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer whitespace-nowrap shadow-lg"
            >
              <Hand className="w-4 h-4" />
              {hud.prompt.kind === 'car'
                ? 'Enter Car'
                : hud.prompt.kind === 'sit'
                ? hud.isSitting
                  ? 'Stand'
                  : 'Sit'
                : hud.prompt.kind === 'wardrobe'
                ? 'Style'
                : hud.prompt.kind === 'footwear'
                ? 'Shoes'
                : 'Talk'}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPhone}
            aria-label="Open Smartphone"
            className="w-12 h-12 rounded-xl bg-[#12161f]/82 border border-white/25 text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <Smartphone className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-end gap-2.5">
          {nearCar && (
            <button
              type="button"
              onClick={onToggleCar}
              aria-label="Enter Vehicle"
              className="w-14 h-14 rounded-full bg-[#0e7490]/92 border-2 border-white/40 text-white flex flex-col items-center justify-center text-[10px] font-semibold active:scale-95 transition-transform cursor-pointer"
            >
              <Car className="w-5 h-5" />
              CAR
            </button>
          )}
          <button
            type="button"
            onClick={onToggleRun}
            aria-label="Toggle Run"
            className={`w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center text-[10px] font-semibold active:scale-95 transition-colors cursor-pointer ${
              hud.isRunning
                ? 'bg-[#f5b942] border-white text-[#12161f]'
                : 'bg-[#12161f]/78 border-white/30 text-white'
            }`}
          >
            <Zap className="w-5 h-5" />
            RUN
          </button>
          <button
            type="button"
            onClick={onJump}
            aria-label="Jump"
            className="w-16 h-16 rounded-full bg-[#12161f]/82 border-2 border-[#f5b942]/80 text-white flex flex-col items-center justify-center text-[10px] font-bold active:bg-[#f5b942] active:text-[#12161f] transition-colors cursor-pointer"
          >
            <Footprints className="w-5 h-5" />
            JUMP
          </button>
        </div>
      </div>
    </>
  );
}
