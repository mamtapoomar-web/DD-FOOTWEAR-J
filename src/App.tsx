import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CloudRain,
  Flower2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Shirt,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { CustomizeModal } from './components/CustomizeModal';
import { FootwearModal } from './components/FootwearModal';
import { MiniMap } from './components/MiniMap';
import { Smartphone } from './components/Smartphone';
import { TouchControls } from './components/TouchControls';
import { GameEngine } from './game/engine';
import {
  CONTACTS,
  DEFAULT_CUSTOMIZATION,
  type CharacterCustomization,
  type FootwearCategory,
  type HudSnapshot,
  type PhoneApp,
  type TimePreset,
  type WeatherType,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  zone: 'DD FOOTWEAR Plaza',
  timeLabel: '10:15',
  timePreset: 'noon',
  weather: 'clear',
  wallet: 15000,
  speedKmh: 0,
  inCar: false,
  carName: '',
  isSitting: false,
  isRunning: false,
  muted: false,
  cameraMode: 'chase',
  playerX: 0,
  playerZ: -14.8,
  playerYaw: Math.PI,
  prompt: null,
  cars: [],
  npcs: [],
  waypoint: null,
  ownedFootwearIds: ['snk-white', 'slp-cream'],
  equippedFootwearId: 'snk-white',
  customization: DEFAULT_CUSTOMIZATION,
  doorOpen: false,
};

function TimeIcon({ preset }: { preset: TimePreset }) {
  if (preset === 'morning') return <Sunrise className="w-4 h-4 text-amber-300" />;
  if (preset === 'noon') return <Sun className="w-4 h-4 text-yellow-300" />;
  if (preset === 'sunset') return <Sunset className="w-4 h-4 text-orange-400" />;
  return <Moon className="w-4 h-4 text-sky-300" />;
}

function WeatherIcon({ weather }: { weather: WeatherType }) {
  if (weather === 'rain') return <CloudRain className="w-4 h-4 text-sky-300" />;
  if (weather === 'petals') return <Flower2 className="w-4 h-4 text-amber-300" />;
  if (weather === 'haze') return <Wind className="w-4 h-4 text-orange-200" />;
  return <Sun className="w-4 h-4 text-yellow-200" />;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const dragRef = useRef<{ active: boolean; id: number; lastX: number; lastY: number }>({
    active: false,
    id: -1,
    lastX: 0,
    lastY: 0,
  });

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneInitialApp, setPhoneInitialApp] = useState<PhoneApp>('home');
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [footwearModalCat, setFootwearModalCat] = useState<FootwearCategory | 'open' | null>(null);
  const [npcDialogId, setNpcDialogId] = useState<string | null>(null);

  const openModalFromEngine = useCallback((kind: 'footwear' | 'wardrobe' | 'npc', payload?: string) => {
    if (kind === 'footwear') {
      setFootwearModalCat((payload as FootwearCategory) || 'open');
    } else if (kind === 'wardrobe') {
      setCustomizeOpen(true);
    } else if (kind === 'npc' && payload) {
      setNpcDialogId(payload);
    }
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new GameEngine(el, setHud, openModalFromEngine);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [openModalFromEngine]);

  // Global shortcut keys for Phone (P) and Pause (Escape)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hud.phase === 'title') return;
      if (e.code === 'KeyP') {
        setPhoneOpen((v) => {
          if (!v) setPhoneInitialApp('home');
          return !v;
        });
      } else if (e.code === 'Escape') {
        if (phoneOpen) setPhoneOpen(false);
        else if (customizeOpen) setCustomizeOpen(false);
        else if (footwearModalCat) setFootwearModalCat(null);
        else if (npcDialogId) setNpcDialogId(null);
        else {
          engineRef.current?.setPhase(hud.phase === 'paused' ? 'playing' : 'paused');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.phase, phoneOpen, customizeOpen, footwearModalCat, npcDialogId]);

  // Camera orbit drag handlers on viewport
  const onViewportDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (hud.phase !== 'playing') return;
    dragRef.current = { active: true, id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
  };
  const onViewportMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.id !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    engineRef.current?.rotateCamera(dx, dy);
  };
  const onViewportUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.id === e.pointerId) {
      dragRef.current.active = false;
    }
  };

  const openPhoneApp = (app: PhoneApp = 'home') => {
    setPhoneInitialApp(app);
    setPhoneOpen(true);
    setCustomizeOpen(false);
    setNpcDialogId(null);
  };

  const activeNpc = npcDialogId ? CONTACTS.find((c) => c.id === npcDialogId) : null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0d1016]">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={mountRef}
        onPointerDown={onViewportDown}
        onPointerMove={onViewportMove}
        onPointerUp={onViewportUp}
        onPointerCancel={onViewportUp}
        className="absolute inset-0 w-full h-full touch-none"
      />

      {/* ==================== TITLE SCREEN ==================== */}
      {hud.phase === 'title' && (
        <div className="absolute inset-0 z-30 flex flex-col justify-end p-6 sm:p-10 pointer-events-none bg-gradient-to-t from-[#0b0e15]/85 via-[#0b0e15]/25 to-transparent">
          <div className="max-w-xl pointer-events-auto space-y-4">
            {/* Bespoke inline SVG Title Lockup */}
            <svg
              viewBox="0 0 540 124"
              className="w-[min(460px,88vw)] h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
              role="img"
              aria-label="DIVYANSHU – DD FOOTWEAR WORLD"
            >
              <g>
                <polygon points="34,16 62,44 34,72 6,44" fill="#f5b942" />
                <text
                  x="34"
                  y="51"
                  textAnchor="middle"
                  fill="#240914"
                  fontFamily="Outfit, sans-serif"
                  fontWeight="800"
                  fontSize="24"
                >
                  DD
                </text>
                <text
                  x="78"
                  y="56"
                  fill="#ffffff"
                  fontFamily="Outfit, sans-serif"
                  fontWeight="800"
                  fontSize="50"
                  letterSpacing="2"
                >
                  DIVYANSHU
                </text>
                <rect x="78" y="68" width="380" height="3" fill="#f5b942" rx="1.5" />
                <text
                  x="78"
                  y="98"
                  fill="#fde68a"
                  fontFamily="Outfit, sans-serif"
                  fontWeight="700"
                  fontSize="24"
                  letterSpacing="5"
                >
                  DD FOOTWEAR WORLD
                </text>
              </g>
            </svg>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => engineRef.current?.startGame()}
                className="h-13 px-8 rounded-xl bg-[#f5b942] hover:bg-[#fbbf24] active:scale-95 text-[#1a0a12] font-display font-bold text-base tracking-wide flex items-center gap-2 shadow-xl transition-transform cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Start Game
              </button>
              <span className="text-xs sm:text-sm text-white/85 font-medium">
                Explore the city · DD FOOTWEAR · Luxury Cars
              </span>
            </div>

            <p className="text-[11px] sm:text-xs text-white/65 tracking-wide">
              Joystick / WASD Move · Space Jump · F Car · E Interact · P Phone · Drag to Look
            </p>
          </div>
        </div>
      )}

      {/* ==================== PLAYING HUD ==================== */}
      {hud.phase === 'playing' && (
        <div className="absolute inset-0 z-10 pointer-events-none">
          {/* Top-Left: MiniMap + Zone + Wallet + Time */}
          <div className="absolute top-3 left-3 flex items-start gap-2.5 pointer-events-auto">
            <MiniMap hud={hud} onClick={() => openPhoneApp('map')} />
            <div className="px-3 py-2 rounded-xl bg-[#0e121a]/82 border border-white/15 text-white shadow-lg">
              <div className="font-display text-xs sm:text-sm font-bold text-[#fde68a] leading-tight whitespace-nowrap">
                {hud.zone}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-white/80 font-mono-num mt-0.5 whitespace-nowrap">
                <span>{hud.timeLabel}</span>
                <span aria-hidden="true" className="text-white/35">·</span>
                <span className="text-emerald-300 font-semibold">₹{hud.wallet.toLocaleString('en-IN')}</span>
              </div>
              {hud.waypoint && (
                <div className="text-[10px] text-amber-300 mt-0.5 whitespace-nowrap">
                  Pin: {hud.waypoint.label}
                </div>
              )}
            </div>
          </div>

          {/* Top-Right: Compact Utility Icons (Time, Weather, Customize, Camera, Mute, Pause) */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => engineRef.current?.cycleTimePreset()}
              title={`Time: ${hud.timePreset}`}
              aria-label="Cycle Time of Day"
              className="w-10 h-10 rounded-xl bg-[#0e121a]/82 border border-white/15 hover:bg-[#1b2230] flex items-center justify-center cursor-pointer"
            >
              <TimeIcon preset={hud.timePreset} />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.cycleWeather()}
              title={`Weather: ${hud.weather}`}
              aria-label="Cycle Weather"
              className="w-10 h-10 rounded-xl bg-[#0e121a]/82 border border-white/15 hover:bg-[#1b2230] flex items-center justify-center cursor-pointer"
            >
              <WeatherIcon weather={hud.weather} />
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomizeOpen((v) => !v);
                setPhoneOpen(false);
              }}
              title="Customize Divyanshu"
              aria-label="Customize Character"
              className="w-10 h-10 rounded-xl bg-[#0e121a]/82 border border-white/15 hover:bg-[#1b2230] flex items-center justify-center cursor-pointer"
            >
              <Shirt className="w-4 h-4 text-[#f9a8d4]" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.cycleCameraMode()}
              title={`Camera: ${hud.cameraMode}`}
              aria-label="Switch Camera Distance"
              className="w-10 h-10 rounded-xl bg-[#0e121a]/82 border border-white/15 hover:bg-[#1b2230] flex items-center justify-center cursor-pointer"
            >
              <Camera className="w-4 h-4 text-white/85" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleMute()}
              aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
              className="w-10 h-10 rounded-xl bg-[#0e121a]/82 border border-white/15 hover:bg-[#1b2230] flex items-center justify-center cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-4 h-4 text-white/50" /> : <Volume2 className="w-4 h-4 text-white/85" />}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.setPhase('paused')}
              aria-label="Pause Game"
              className="w-10 h-10 rounded-xl bg-[#0e121a]/82 border border-white/15 hover:bg-[#1b2230] flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4 text-white" />
            </button>
          </div>

          {/* Contextual Interactive Prompt (Top Center) */}
          {hud.prompt && !phoneOpen && !customizeOpen && !footwearModalCat && !npcDialogId && (
            <div className="absolute top-18 sm:top-4 left-1/2 -translate-x-1/2 pointer-events-auto">
              <button
                type="button"
                onClick={() => engineRef.current?.triggerInteract()}
                className="px-4 py-2 rounded-xl bg-[#260d18]/92 border border-[#f5b942]/70 text-white shadow-xl flex flex-col items-center active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
              >
                <span className="text-xs font-bold text-[#fde68a]">{hud.prompt.label}</span>
                {hud.prompt.sublabel && <span className="text-[10px] text-white/70">{hud.prompt.sublabel}</span>}
              </button>
            </div>
          )}

          {/* Touch & Mobile Landscape Controls */}
          {!phoneOpen && !customizeOpen && !footwearModalCat && (
            <TouchControls
              hud={hud}
              onJoystick={(x, y) => engineRef.current?.setJoystick(x, y)}
              onDriveControl={(c, a) => engineRef.current?.setDriveControl(c, a)}
              onJump={() => engineRef.current?.triggerJump()}
              onToggleRun={() => engineRef.current?.toggleRun()}
              onToggleCar={() => engineRef.current?.toggleCar()}
              onInteract={() => engineRef.current?.triggerInteract()}
              onOpenPhone={() => openPhoneApp('home')}
              onHorn={() => engineRef.current?.honkHorn()}
            />
          )}
        </div>
      )}

      {/* ==================== NPC DIALOGUE CARD ==================== */}
      {activeNpc && hud.phase === 'playing' && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[min(460px,92vw)] bg-[#141720]/96 border border-[#f5b942]/50 rounded-2xl p-4 shadow-2xl pointer-events-auto">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-white shrink-0"
                style={{ backgroundColor: activeNpc.avatarColor }}
              >
                {activeNpc.name[0]}
              </div>
              <div>
                <div className="font-display text-sm font-bold text-[#fde68a]">{activeNpc.name}</div>
                <div className="text-[11px] text-white/60">{activeNpc.role}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNpcDialogId(null)}
              aria-label="Close Dialogue"
              className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-white/90 mt-2.5 leading-relaxed">“{activeNpc.greeting}”</p>
        </div>
      )}

      {/* ==================== MODALS & SMARTPHONE ==================== */}
      {phoneOpen && (
        <Smartphone
          hud={hud}
          initialApp={phoneInitialApp}
          onClose={() => setPhoneOpen(false)}
          onSetWaypoint={(x, z, label) => engineRef.current?.setWaypoint(x, z, label)}
          onFastTravel={(x, z) => engineRef.current?.fastTravel(x, z)}
          onCapturePhoto={() => engineRef.current?.capturePhoto() ?? ''}
          onOpenStyle={() => setCustomizeOpen(true)}
        />
      )}

      {customizeOpen && (
        <CustomizeModal
          customization={hud.customization}
          ownedIds={hud.ownedFootwearIds}
          onChange={(c: CharacterCustomization) => engineRef.current?.updateCustomization(c)}
          onEquipFootwear={(id) => engineRef.current?.buyOrEquipFootwear(id)}
          onClose={() => setCustomizeOpen(false)}
        />
      )}

      {footwearModalCat && (
        <FootwearModal
          initialCategory={footwearModalCat === 'open' ? undefined : footwearModalCat}
          ownedIds={hud.ownedFootwearIds}
          equippedId={hud.equippedFootwearId}
          wallet={hud.wallet}
          onSelect={(id) => engineRef.current?.buyOrEquipFootwear(id) ?? { ok: false, message: 'Unavailable' }}
          onClose={() => setFootwearModalCat(null)}
        />
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 pointer-events-auto">
          <div className="w-[min(360px,92vw)] bg-[#151822] border border-[#f5b942]/40 rounded-2xl p-6 shadow-2xl text-white space-y-5">
            <div className="text-center">
              <h2 className="font-display text-2xl font-bold text-[#fde68a]">Paused</h2>
              <p className="text-xs text-white/65 mt-0.5">{hud.zone} · {hud.timeLabel}</p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase('playing')}
                className="w-full h-11 rounded-xl bg-[#f5b942] hover:bg-[#fbbf24] text-[#141720] font-display font-bold text-sm cursor-pointer"
              >
                Resume Game
              </button>
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.resetPosition();
                  engineRef.current?.setPhase('playing');
                }}
                className="w-full h-11 rounded-xl bg-white/10 hover:bg-white/18 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Return to DD FOOTWEAR
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase('title')}
                className="w-full h-10 rounded-xl bg-white/5 hover:bg-white/12 text-white/75 text-xs font-medium cursor-pointer"
              >
                Back to Title Screen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
