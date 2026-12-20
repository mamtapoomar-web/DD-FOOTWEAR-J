import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  Download,
  Map as MapIcon,
  MessageSquare,
  Navigation,
  Phone,
  PhoneOff,
  Send,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { gameAudio } from '../game/audio';
import {
  CONTACTS,
  INITIAL_MESSAGES,
  STATIC_MAP_MARKERS,
  type CapturedPhoto,
  type ContactEntry,
  type HudSnapshot,
  type MessageThread,
  type PhoneApp,
} from '../game/types';

interface SmartphoneProps {
  hud: HudSnapshot;
  initialApp?: PhoneApp;
  onClose: () => void;
  onSetWaypoint: (x: number, z: number, label: string) => void;
  onFastTravel: (x: number, z: number) => void;
  onCapturePhoto: () => string;
  onOpenStyle: () => void;
}

const QUICK_REPLIES = [
  'On my way!',
  'Thanks for the update!',
  'See you at DD FOOTWEAR.',
  'How are the new arrivals?',
];

export function Smartphone({
  hud,
  initialApp = 'home',
  onClose,
  onSetWaypoint,
  onFastTravel,
  onCapturePhoto,
  onOpenStyle,
}: SmartphoneProps) {
  const [app, setApp] = useState<PhoneApp>(initialApp);
  const [dialNumber, setDialNumber] = useState('');
  const [activeCall, setActiveCall] = useState<{ contact: ContactEntry; state: 'ringing' | 'connected'; seconds: number } | null>(null);
  const [threads, setThreads] = useState<MessageThread[]>(INITIAL_MESSAGES);
  const [activeThreadId, setActiveThreadId] = useState<string>('priya');
  const [draftMsg, setDraftMsg] = useState('');
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [viewingPhoto, setViewingPhoto] = useState<CapturedPhoto | null>(null);
  const mapCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setApp(initialApp);
  }, [initialApp]);

  // Call timer
  useEffect(() => {
    if (!activeCall) {
      gameAudio.stopRing();
      return;
    }
    if (activeCall.state === 'ringing') {
      gameAudio.startRing();
      const t = window.setTimeout(() => {
        gameAudio.stopRing();
        gameAudio.playChime();
        setActiveCall((prev) => (prev ? { ...prev, state: 'connected', seconds: 0 } : null));
      }, 2100);
      return () => {
        clearTimeout(t);
        gameAudio.stopRing();
      };
    }
    const tick = window.setInterval(() => {
      setActiveCall((prev) => (prev ? { ...prev, seconds: prev.seconds + 1 } : null));
    }, 1000);
    return () => clearInterval(tick);
  }, [activeCall?.state, activeCall?.contact.id]);

  // Draw live interactive Map App canvas
  useEffect(() => {
    if (app !== 'map') return;
    const c = mapCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const w = c.width;
    const h = c.height;
    const halfW = w / 2;
    const halfH = h / 2;
    const scale = w / 140;

    ctx.fillStyle = '#121824';
    ctx.fillRect(0, 0, w, h);

    // Park
    ctx.fillStyle = '#1c4d35';
    ctx.fillRect(halfW + (-52) * scale, halfH + 16 * scale, 36 * scale, 36 * scale);

    // Residential block
    ctx.fillStyle = '#252f42';
    ctx.fillRect(halfW + 18 * scale, halfH + 18 * scale, 30 * scale, 30 * scale);

    // Roads
    ctx.fillStyle = '#333f52';
    ctx.fillRect(0, halfH - 7 * scale, w, 14 * scale);
    ctx.fillRect(halfW - 7 * scale, 0, 14 * scale, h);
    ctx.strokeStyle = '#333f52';
    ctx.lineWidth = 11 * scale;
    ctx.strokeRect(halfW - 58 * scale, halfH - 58 * scale, 116 * scale, 116 * scale);

    // DD Footwear HQ
    ctx.fillStyle = '#701a3a';
    ctx.fillRect(halfW - 18 * scale, halfH - 48 * scale, 36 * scale, 24 * scale);
    ctx.strokeStyle = '#f5b942';
    ctx.lineWidth = 2;
    ctx.strokeRect(halfW - 18 * scale, halfH - 48 * scale, 36 * scale, 24 * scale);

    // Metro Mall
    ctx.fillStyle = '#9a4f3f';
    ctx.fillRect(halfW + 26 * scale, halfH - 43 * scale, 24 * scale, 18 * scale);

    // Labels & landmarks
    ctx.font = 'bold 10px Plus Jakarta Sans, sans-serif';
    ctx.textAlign = 'center';
    STATIC_MAP_MARKERS.forEach((m) => {
      const mx = halfW + m.x * scale;
      const my = halfH + m.z * scale;
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(m.label, mx, my - 7);
    });

    // Cars
    hud.cars.forEach((car) => {
      const cx = halfW + car.x * scale;
      const cy = halfH + car.z * scale;
      ctx.fillStyle = car.color;
      ctx.fillRect(cx - 3.5, cy - 3.5, 7, 7);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - 3.5, cy - 3.5, 7, 7);
    });

    // Waypoint
    if (hud.waypoint) {
      const wx = halfW + hud.waypoint.x * scale;
      const wy = halfH + hud.waypoint.z * scale;
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(wx, wy, 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player arrow
    const px = halfW + hud.playerX * scale;
    const py = halfH + hud.playerZ * scale;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-hud.playerYaw);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(-5.5, -5);
    ctx.lineTo(0, -2.5);
    ctx.lineTo(5.5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [app, hud]);

  const startCall = (contact: ContactEntry) => {
    setActiveCall({ contact, state: 'ringing', seconds: 0 });
    setApp('calls');
  };

  const endCall = () => {
    gameAudio.stopRing();
    gameAudio.playClick();
    setActiveCall(null);
  };

  const sendMessage = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    gameAudio.playClick();
    const newMsg = { id: `u-${Date.now()}`, from: 'me' as const, text: clean, time: hud.timeLabel };
    setThreads((prev) =>
      prev.map((th) => (th.contactId === activeThreadId ? { ...th, messages: [...th.messages, newMsg] } : th))
    );
    setDraftMsg('');

    const contact = CONTACTS.find((c) => c.id === activeThreadId);
    if (contact) {
      window.setTimeout(() => {
        gameAudio.playChime();
        const reply = {
          id: `r-${Date.now()}`,
          from: 'them' as const,
          text:
            clean.toLowerCase().includes('new')
              ? 'We just stocked the DD Velocity Pro sneakers, DD Royal Heels, and DD Monsoon Slides!'
              : clean.toLowerCase().includes('way')
              ? `Awesome! I will be waiting for you near ${contact.location}.`
              : `Got it, Divyanshu! ${contact.greeting.split('.')[0]}.`,
          time: hud.timeLabel,
        };
        setThreads((prev) =>
          prev.map((th) => (th.contactId === activeThreadId ? { ...th, messages: [...th.messages, reply] } : th))
        );
      }, 900);
    }
  };

  const takePhoto = () => {
    const url = onCapturePhoto();
    const photo: CapturedPhoto = {
      id: `ph-${Date.now()}`,
      dataUrl: url,
      timeLabel: hud.timeLabel,
      zone: hud.zone,
    };
    setPhotos((prev) => [photo, ...prev]);
    setViewingPhoto(photo);
  };

  const formatDuration = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const activeThread = threads.find((t) => t.contactId === activeThreadId);
  const activeContact = CONTACTS.find((c) => c.id === activeThreadId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end p-3 sm:p-5 pointer-events-none">
      {/* Slim Android Phone Frame positioned cleanly on right so city remains visible */}
      <div className="pointer-events-auto w-[min(320px,92vw)] h-[min(560px,92vh)] rounded-[2rem] bg-[#0b0e14] border-[4px] border-[#2e3440] shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Status bar */}
        <div className="flex items-center justify-between px-5 pt-2.5 pb-1.5 text-[11px] text-white/80 bg-[#0b0e14]">
          <span className="font-mono-num font-semibold">{hud.timeLabel}</span>
          <div className="w-12 h-3 rounded-full bg-[#1a1f2b]" />
          <div className="flex items-center gap-2">
            <span className="text-[10px] capitalize text-[#fde68a]">{hud.weather}</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Phone"
              className="w-6 h-6 -mr-1 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* App top bar when inside sub-app */}
        {app !== 'home' && (
          <div className="flex items-center justify-between px-3 py-2 bg-[#141923] border-b border-white/10">
            <button
              type="button"
              onClick={() => {
                setViewingPhoto(null);
                setApp('home');
              }}
              className="flex items-center gap-1 text-xs font-semibold text-[#fde68a] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Home
            </button>
            <span className="text-xs font-semibold capitalize text-white/90">{app}</span>
            <span className="w-10" />
          </div>
        )}

        {/* Screen content */}
        <div className="flex-1 overflow-hidden flex flex-col bg-[#10151f]">
          {/* HOME SCREEN */}
          {app === 'home' && (
            <div className="flex-1 p-4 flex flex-col justify-between bg-gradient-to-b from-[#2f0f20] via-[#171324] to-[#0e1522]">
              <div className="pt-2">
                <div className="font-mono-num text-4xl font-bold text-white leading-none">{hud.timeLabel}</div>
                <div className="text-xs text-[#fde68a] mt-1">{hud.zone}</div>
                <div className="text-[11px] text-white/65 mt-0.5">
                  Wallet ₹{hud.wallet.toLocaleString('en-IN')} · {hud.weather}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 my-4">
                {[
                  { id: 'calls' as PhoneApp, label: 'Calls', icon: Phone, bg: 'bg-emerald-600' },
                  { id: 'contacts' as PhoneApp, label: 'Contacts', icon: Users, bg: 'bg-sky-600' },
                  { id: 'messages' as PhoneApp, label: 'Messages', icon: MessageSquare, bg: 'bg-amber-600' },
                  { id: 'camera' as PhoneApp, label: 'Camera', icon: Camera, bg: 'bg-rose-600' },
                  { id: 'map' as PhoneApp, label: 'Map', icon: MapIcon, bg: 'bg-teal-600' },
                  { id: 'style' as PhoneApp, label: 'Style', icon: Sparkles, bg: 'bg-fuchsia-700' },
                ].map(({ id, label, icon: Icon, bg }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      if (id === 'style') {
                        onClose();
                        onOpenStyle();
                      } else {
                        setApp(id);
                      }
                    }}
                    className="flex flex-col items-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
                  >
                    <div className={`w-13 h-13 rounded-2xl ${bg} flex items-center justify-center shadow-lg border border-white/15`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-[11px] font-medium text-white/90">{label}</span>
                  </button>
                ))}
              </div>

              <div className="text-center text-[10px] text-white/50 pb-1">
                DIVYANSHU · DD Footwear Mobile
              </div>
            </div>
          )}

          {/* MAP APP */}
          {app === 'map' && (
            <div className="flex-1 flex flex-col p-3 gap-2.5 overflow-y-auto slim-scroll">
              <div className="rounded-xl overflow-hidden border border-white/15 shrink-0">
                <canvas ref={mapCanvasRef} width={280} height={220} className="w-full h-auto block" />
              </div>
              <div className="space-y-1.5">
                {STATIC_MAP_MARKERS.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                      <span className="text-xs font-medium truncate">{m.label}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSetWaypoint(m.x, m.z + (m.id === 'hq' ? 14 : 6), m.label)}
                        className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-semibold cursor-pointer"
                      >
                        Pin
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onFastTravel(m.x, m.z + (m.id === 'hq' ? 14 : 11));
                          onClose();
                        }}
                        className="px-2 py-1 rounded bg-[#f5b942] text-[#12161f] text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                      >
                        <Navigation className="w-2.5 h-2.5" />
                        Go
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CALLS / DIALER APP */}
          {app === 'calls' && (
            <div className="flex-1 flex flex-col p-4 justify-between">
              {activeCall ? (
                <div className="flex-1 flex flex-col items-center justify-between py-6 text-center">
                  <div>
                    <div
                      className="w-20 h-20 rounded-full mx-auto flex items-center justify-center font-display text-2xl font-bold text-white shadow-xl"
                      style={{ backgroundColor: activeCall.contact.avatarColor }}
                    >
                      {activeCall.contact.name[0]}
                    </div>
                    <h3 className="font-display text-lg font-bold mt-4">{activeCall.contact.name}</h3>
                    <p className="text-xs text-[#fde68a] mt-0.5">
                      {activeCall.state === 'ringing' ? 'Calling...' : formatDuration(activeCall.seconds)}
                    </p>
                  </div>

                  {activeCall.state === 'connected' && (
                    <div className="p-3 rounded-xl bg-white/8 border border-white/10 text-xs text-white/90 leading-relaxed">
                      “{activeCall.contact.greeting}”
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={endCall}
                    aria-label="End Call"
                    className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center shadow-lg cursor-pointer"
                  >
                    <PhoneOff className="w-7 h-7" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="text-center py-2">
                    <div className="font-mono-num text-xl font-bold min-h-[28px] text-[#fde68a] tracking-wider">
                      {dialNumber || 'Enter Number'}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 my-2">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          gameAudio.playClick();
                          setDialNumber((p) => (p.length < 12 ? p + k : p));
                        }}
                        className="h-12 rounded-xl bg-white/8 hover:bg-white/15 font-mono-num text-lg font-semibold cursor-pointer"
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-center gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => setDialNumber((p) => p.slice(0, -1))}
                      className="px-4 h-12 rounded-xl bg-white/10 text-xs font-semibold cursor-pointer"
                    >
                      Del
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const match =
                          CONTACTS.find((c) => c.phone.replace(/\D/g, '').endsWith(dialNumber.replace(/\D/g, '')) && dialNumber.length > 0) ||
                          CONTACTS[0];
                        startCall(match);
                      }}
                      className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center justify-center shadow-lg cursor-pointer"
                      aria-label="Place Call"
                    >
                      <Phone className="w-6 h-6" />
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* CONTACTS APP */}
          {app === 'contacts' && (
            <div className="flex-1 overflow-y-auto slim-scroll p-3 space-y-2">
              {CONTACTS.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm shrink-0"
                      style={{ backgroundColor: c.avatarColor }}
                    >
                      {c.name[0]}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{c.name}</div>
                      <div className="text-[10px] text-white/60 truncate">{c.role}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveThreadId(c.id);
                        setApp('messages');
                      }}
                      className="w-8 h-8 rounded-lg bg-amber-600/80 flex items-center justify-center cursor-pointer"
                      aria-label={`Message ${c.name}`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startCall(c)}
                      className="w-8 h-8 rounded-lg bg-emerald-600/85 flex items-center justify-center cursor-pointer"
                      aria-label={`Call ${c.name}`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* MESSAGES APP */}
          {app === 'messages' && (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex gap-1.5 px-2.5 py-2 border-b border-white/10 overflow-x-auto slim-scroll">
                {CONTACTS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveThreadId(c.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      activeThreadId === c.id ? 'bg-[#f5b942] text-[#12161f]' : 'bg-white/8 text-white/75'
                    }`}
                  >
                    {c.name.split(' ')[0]}
                  </button>
                ))}
              </div>
              <div className="flex-1 overflow-y-auto slim-scroll p-3 space-y-2">
                <div className="text-[10px] text-center text-white/45 mb-1">{activeContact?.role}</div>
                {activeThread?.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[85%] px-3 py-2 rounded-xl text-xs leading-snug ${
                      m.from === 'me'
                        ? 'ml-auto bg-[#be185d] text-white'
                        : 'mr-auto bg-white/10 text-white/90'
                    }`}
                  >
                    <div>{m.text}</div>
                    <div className="text-[9px] opacity-60 mt-0.5 text-right">{m.time}</div>
                  </div>
                ))}
              </div>
              <div className="px-2.5 py-1.5 flex gap-1 overflow-x-auto slim-scroll border-t border-white/10">
                {QUICK_REPLIES.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => sendMessage(qr)}
                    className="px-2 py-1 rounded-lg bg-white/10 text-[10px] whitespace-nowrap shrink-0 cursor-pointer hover:bg-white/20"
                  >
                    {qr}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(draftMsg);
                }}
                className="flex items-center gap-1.5 p-2.5 bg-[#141923] border-t border-white/10"
              >
                <input
                  value={draftMsg}
                  onChange={(e) => setDraftMsg(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 bg-white/8 rounded-lg px-3 py-2 text-xs text-white outline-none focus:ring-1 focus:ring-[#f5b942]"
                />
                <button
                  type="submit"
                  aria-label="Send Message"
                  className="w-9 h-9 rounded-lg bg-[#f5b942] text-[#12161f] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* CAMERA APP (Live 3D Screenshot + Gallery) */}
          {app === 'camera' && (
            <div className="flex-1 flex flex-col p-3 gap-2.5 overflow-y-auto slim-scroll">
              {viewingPhoto ? (
                <div className="flex-1 flex flex-col gap-2">
                  <img
                    src={viewingPhoto.dataUrl}
                    alt={`Captured at ${viewingPhoto.zone}`}
                    className="w-full rounded-xl border border-white/20"
                  />
                  <div className="flex items-center justify-between text-xs text-white/75">
                    <span>{viewingPhoto.zone}</span>
                    <span className="font-mono-num">{viewingPhoto.timeLabel}</span>
                  </div>
                  <div className="flex gap-2 mt-auto">
                    <button
                      type="button"
                      onClick={() => setViewingPhoto(null)}
                      className="flex-1 py-2.5 rounded-xl bg-white/10 text-xs font-semibold cursor-pointer"
                    >
                      Back
                    </button>
                    <a
                      href={viewingPhoto.dataUrl}
                      download={`divyanshu-${viewingPhoto.id}.jpg`}
                      className="flex-1 py-2.5 rounded-xl bg-[#f5b942] text-[#12161f] text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Save
                    </a>
                  </div>
                </div>
              ) : (
                <>
                  <div className="rounded-xl bg-[#1a2232] border border-white/15 p-4 text-center flex flex-col items-center gap-3">
                    <div className="text-xs text-white/80">
                      Capture a real snapshot of your current 3D view at <strong className="text-[#fde68a]">{hud.zone}</strong>
                    </div>
                    <button
                      type="button"
                      onClick={takePhoto}
                      className="w-16 h-16 rounded-full bg-white border-4 border-[#f5b942] flex items-center justify-center active:scale-90 transition-transform cursor-pointer shadow-lg"
                      aria-label="Take Photo"
                    >
                      <Camera className="w-7 h-7 text-[#12161f]" />
                    </button>
                    <span className="text-[11px] text-white/55">Tap shutter to capture</span>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-white/75 mb-2">Gallery ({photos.length})</h4>
                    {photos.length === 0 ? (
                      <div className="text-center py-6 text-[11px] text-white/45">No photos captured yet.</div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        {photos.map((ph) => (
                          <button
                            key={ph.id}
                            type="button"
                            onClick={() => setViewingPhoto(ph)}
                            className="rounded-lg overflow-hidden border border-white/15 cursor-pointer"
                          >
                            <img src={ph.dataUrl} alt={ph.zone} className="w-full h-20 object-cover block" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Bottom home indicator */}
        <div className="py-2 bg-[#0b0e14] flex justify-center">
          <button
            type="button"
            onClick={() => setApp('home')}
            aria-label="Phone Home"
            className="w-24 h-1.5 rounded-full bg-white/30 hover:bg-white/60 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
