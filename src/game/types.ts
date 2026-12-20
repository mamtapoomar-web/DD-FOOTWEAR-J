export type GamePhase = 'title' | 'playing' | 'paused';

export type TimePreset = 'morning' | 'noon' | 'sunset' | 'night';

export type WeatherType = 'clear' | 'haze' | 'rain' | 'petals';

export type OutfitStyle = 'kurti' | 'anarkali' | 'blazer' | 'casual';

export type HairStyle = 'ponytail' | 'flowing' | 'braid' | 'bob';

export type FootwearCategory = 'sneakers' | 'shoes' | 'sandals' | 'slippers';

export type CameraMode = 'chase' | 'close' | 'wide';

export type PhoneApp = 'home' | 'map' | 'calls' | 'contacts' | 'messages' | 'camera' | 'style';

export interface CharacterCustomization {
  outfit: OutfitStyle;
  primaryColor: string;
  accentColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  skinTone: string;
  footwearCategory: FootwearCategory;
  footwearColor: string;
}

export interface FootwearItem {
  id: string;
  name: string;
  category: FootwearCategory;
  price: number;
  color: string;
  soleColor: string;
  description: string;
  tag: string;
}

export interface CarInfo {
  id: string;
  name: string;
  modelType: 'sports' | 'sedan' | 'convertible';
  color: string;
  accentColor: string;
  maxSpeed: number;
  accel: number;
  handling: number;
  spawnX: number;
  spawnZ: number;
  spawnRot: number;
}

export interface InteractPrompt {
  id: string;
  kind: 'car' | 'footwear' | 'sit' | 'wardrobe' | 'npc' | 'door';
  label: string;
  sublabel?: string;
  payload?: string;
}

export interface MapMarker {
  id: string;
  x: number;
  z: number;
  label: string;
  kind: 'hq' | 'mall' | 'park' | 'home' | 'car' | 'chai' | 'npc';
  color: string;
}

export interface ContactEntry {
  id: string;
  name: string;
  role: string;
  phone: string;
  avatarColor: string;
  greeting: string;
  location: string;
}

export interface MessageItem {
  id: string;
  from: 'them' | 'me';
  text: string;
  time: string;
}

export interface MessageThread {
  contactId: string;
  messages: MessageItem[];
}

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  timeLabel: string;
  zone: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  zone: string;
  timeLabel: string;
  timePreset: TimePreset;
  weather: WeatherType;
  wallet: number;
  speedKmh: number;
  inCar: boolean;
  carName: string;
  isSitting: boolean;
  isRunning: boolean;
  muted: boolean;
  cameraMode: CameraMode;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  prompt: InteractPrompt | null;
  cars: Array<{ id: string; x: number; z: number; yaw: number; name: string; color: string }>;
  npcs: Array<{ id: string; x: number; z: number; name: string }>;
  waypoint: { x: number; z: number; label: string } | null;
  ownedFootwearIds: string[];
  equippedFootwearId: string;
  customization: CharacterCustomization;
  doorOpen: boolean;
}

export const DEFAULT_CUSTOMIZATION: CharacterCustomization = {
  outfit: 'kurti',
  primaryColor: '#be185d',
  accentColor: '#f59e0b',
  hairStyle: 'ponytail',
  hairColor: '#1a1210',
  skinTone: '#d99e76',
  footwearCategory: 'sneakers',
  footwearColor: '#f8fafc',
};

export const OUTFIT_OPTIONS: Array<{ id: OutfitStyle; label: string; desc: string }> = [
  { id: 'kurti', label: 'Kurti & Palazzo', desc: 'Modern everyday Indian chic' },
  { id: 'anarkali', label: 'Festive Anarkali', desc: 'Flared hem with gold border' },
  { id: 'blazer', label: 'Indo-Western', desc: 'Tailored blazer & ethnic cut' },
  { id: 'casual', label: 'Fusion Casual', desc: 'Denim with cropped kurti top' },
];

export const OUTFIT_PALETTES = [
  { label: 'Rani Pink', primary: '#be185d', accent: '#f59e0b' },
  { label: 'Royal Teal', primary: '#0f766e', accent: '#fbbf24' },
  { label: 'Marigold', primary: '#d97706', accent: '#7c2d12' },
  { label: 'Indigo Silk', primary: '#1e3a8a', accent: '#f472b6' },
  { label: 'Emerald', primary: '#065f46', accent: '#fcd34d' },
  { label: 'Ivory Gold', primary: '#f5f0e6', accent: '#b45309' },
  { label: 'Plum', primary: '#6b21a8', accent: '#facc15' },
  { label: 'Coral', primary: '#dc2626', accent: '#fde68a' },
];

export const SKIN_TONES = [
  { label: 'Warm Ivory', color: '#ecc2a0' },
  { label: 'Golden Beige', color: '#dfaa82' },
  { label: 'Honey', color: '#cf9368' },
  { label: 'Caramel', color: '#b47449' },
  { label: 'Bronze', color: '#8d5531' },
];

export const HAIR_COLORS = [
  { label: 'Jet Black', color: '#171211' },
  { label: 'Espresso', color: '#2e1d16' },
  { label: 'Chestnut', color: '#542d1b' },
  { label: 'Burgundy', color: '#581c2c' },
];

export const FOOTWEAR_CATALOG: FootwearItem[] = [
  {
    id: 'snk-white',
    name: 'DD Aero Pulse',
    category: 'sneakers',
    price: 2499,
    color: '#f8fafc',
    soleColor: '#f59e0b',
    description: 'Breathable knit upper with cushioned city sole.',
    tag: 'Signature',
  },
  {
    id: 'snk-coral',
    name: 'DD Jaipur Runner',
    category: 'sneakers',
    price: 2899,
    color: '#e11d48',
    soleColor: '#f8fafc',
    description: 'Lightweight street runner with bold energy midsole.',
    tag: 'Bestseller',
  },
  {
    id: 'snk-teal',
    name: 'DD Velocity Pro',
    category: 'sneakers',
    price: 3299,
    color: '#0d9488',
    soleColor: '#0f172a',
    description: 'Sport-grade grip crafted for long city walks.',
    tag: 'New Drop',
  },
  {
    id: 'sho-gold',
    name: 'DD Royal Heel',
    category: 'shoes',
    price: 3499,
    color: '#d97706',
    soleColor: '#78350f',
    description: 'Sculpted metallic block heel for festive evenings.',
    tag: 'Showroom Pick',
  },
  {
    id: 'sho-black',
    name: 'DD Executive Loafer',
    category: 'shoes',
    price: 2999,
    color: '#1e293b',
    soleColor: '#334155',
    description: 'Polished leather finish tailored for office meetings.',
    tag: 'Executive',
  },
  {
    id: 'sho-plum',
    name: 'DD Velvet Court',
    category: 'shoes',
    price: 3199,
    color: '#7e22ce',
    soleColor: '#4c1d95',
    description: 'Soft velvet upper with tapered gold-accent toe.',
    tag: 'Limited',
  },
  {
    id: 'snd-tan',
    name: 'DD Artisan Strappy',
    category: 'sandals',
    price: 1699,
    color: '#b45309',
    soleColor: '#78350f',
    description: 'Hand-stitched tan leather straps with memory footbed.',
    tag: 'Classic',
  },
  {
    id: 'snd-rose',
    name: 'DD Lotus Wedge',
    category: 'sandals',
    price: 1999,
    color: '#db2777',
    soleColor: '#f5deb3',
    description: 'Comfort wedge sandal designed for festive elegance.',
    tag: 'Popular',
  },
  {
    id: 'slp-cream',
    name: 'DD Cloud Chappal',
    category: 'slippers',
    price: 899,
    color: '#f5ebe0',
    soleColor: '#a16207',
    description: 'Ultra-soft cushioned slip-on for relaxed afternoons.',
    tag: 'Everyday',
  },
  {
    id: 'slp-indigo',
    name: 'DD Monsoon Slide',
    category: 'slippers',
    price: 799,
    color: '#1d4ed8',
    soleColor: '#0f172a',
    description: 'Quick-dry anti-slip sole built for rainy streets.',
    tag: 'All-Weather',
  },
];

export const CAR_SPECS: CarInfo[] = [
  {
    id: 'car-sports',
    name: 'Aurelia GT Coupe',
    modelType: 'sports',
    color: '#c81e2f',
    accentColor: '#111827',
    maxSpeed: 31,
    accel: 18,
    handling: 2.35,
    spawnX: -9,
    spawnZ: -12.5,
    spawnRot: Math.PI / 2,
  },
  {
    id: 'car-sedan',
    name: 'Surya LX Sedan',
    modelType: 'sedan',
    color: '#1e293b',
    accentColor: '#d4af37',
    maxSpeed: 24,
    accel: 13.5,
    handling: 1.95,
    spawnX: 25,
    spawnZ: -12.5,
    spawnRot: -Math.PI / 2,
  },
  {
    id: 'car-conv',
    name: 'Vayu RS Spyder',
    modelType: 'convertible',
    color: '#0e7490',
    accentColor: '#f8fafc',
    maxSpeed: 34,
    accel: 21,
    handling: 2.55,
    spawnX: -12,
    spawnZ: 22,
    spawnRot: Math.PI,
  },
];

export const CONTACTS: ContactEntry[] = [
  {
    id: 'priya',
    name: 'Priya Sharma',
    role: 'Reception · DD FOOTWEAR',
    phone: '+91 98201 44102',
    avatarColor: '#be185d',
    greeting: 'Namaste Divyanshu! Welcome back to DD FOOTWEAR. The new festive collection is arranged in the main showroom.',
    location: 'Reception Desk',
  },
  {
    id: 'rajesh',
    name: 'Rajesh Verma',
    role: 'General Manager',
    phone: '+91 98201 44100',
    avatarColor: '#1e3a8a',
    greeting: 'Good to hear from you, Divyanshu! Our quarterly dispatch is ready in the warehouse and the Aurelia GT is fueled outside.',
    location: 'Executive Office',
  },
  {
    id: 'neha',
    name: 'Neha Kulkarni',
    role: 'Showroom Stylist',
    phone: '+91 98201 44115',
    avatarColor: '#0f766e',
    greeting: 'Hey Divyanshu! Check out the sneaker island—DD Velocity Pro just arrived and matches your outfit brilliantly.',
    location: 'Showroom Floor',
  },
  {
    id: 'aman',
    name: 'Aman Patel',
    role: 'Warehouse Lead',
    phone: '+91 98201 44128',
    avatarColor: '#b45309',
    greeting: 'All stock crates for sneakers, sandals, and chappals are sorted in the back bay. Swing by whenever you want to inspect.',
    location: 'Warehouse Bay',
  },
  {
    id: 'home',
    name: 'Maa (Home)',
    role: 'Residential Villa',
    phone: '+91 98111 22008',
    avatarColor: '#6b21a8',
    greeting: 'Beta, enjoy the drive around the city! Take a stroll by Shanti Park when the weather cools down.',
    location: 'Gulmohar Villas',
  },
];

export const INITIAL_MESSAGES: MessageThread[] = [
  {
    contactId: 'priya',
    messages: [
      { id: 'm1', from: 'them', text: 'Good morning Divyanshu! The showroom doors are open and sparkling clean.', time: '09:15' },
      { id: 'm2', from: 'them', text: 'Your Aurelia GT Coupe is parked right by the front fountain plaza.', time: '09:17' },
    ],
  },
  {
    contactId: 'rajesh',
    messages: [
      { id: 'm3', from: 'them', text: 'Reminder: Drop by the executive office whenever you are ready to review the new sandal line.', time: '10:02' },
    ],
  },
  {
    contactId: 'neha',
    messages: [
      { id: 'm4', from: 'them', text: 'Try the customization mirror beside reception to pair outfits with our new sneakers!', time: '10:30' },
    ],
  },
  {
    contactId: 'aman',
    messages: [
      { id: 'm5', from: 'them', text: 'Fresh cartons of DD Monsoon Slides just unloaded in the warehouse.', time: '11:05' },
    ],
  },
  {
    contactId: 'home',
    messages: [
      { id: 'm6', from: 'them', text: 'Have a wonderful day at DD FOOTWEAR! Send me a photo from the camera app.', time: '08:45' },
    ],
  },
];

export const STATIC_MAP_MARKERS: MapMarker[] = [
  { id: 'hq', x: 0, z: -30, label: 'DD FOOTWEAR', kind: 'hq', color: '#f59e0b' },
  { id: 'mall', x: 38, z: -30, label: 'Metro Mall', kind: 'mall', color: '#ec4899' },
  { id: 'park', x: -34, z: 34, label: 'Shanti Park', kind: 'park', color: '#10b981' },
  { id: 'home', x: 34, z: 34, label: 'Gulmohar Villas', kind: 'home', color: '#60a5fa' },
  { id: 'chai', x: 14, z: 14, label: 'Chai Corner', kind: 'chai', color: '#fb923c' },
];
