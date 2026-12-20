import { X } from 'lucide-react';
import {
  FOOTWEAR_CATALOG,
  HAIR_COLORS,
  OUTFIT_OPTIONS,
  OUTFIT_PALETTES,
  SKIN_TONES,
  type CharacterCustomization,
  type HairStyle,
} from '../game/types';

interface CustomizeModalProps {
  customization: CharacterCustomization;
  ownedIds: string[];
  onChange: (next: CharacterCustomization) => void;
  onEquipFootwear: (id: string) => void;
  onClose: () => void;
}

const HAIR_OPTIONS: Array<{ id: HairStyle; label: string }> = [
  { id: 'ponytail', label: 'Sleek Ponytail' },
  { id: 'flowing', label: 'Flowing Long' },
  { id: 'braid', label: 'Classic Braid' },
  { id: 'bob', label: 'Trendy Bob' },
];

export function CustomizeModal({
  customization,
  ownedIds,
  onChange,
  onEquipFootwear,
  onClose,
}: CustomizeModalProps) {
  const ownedFootwear = FOOTWEAR_CATALOG.filter((item) => ownedIds.includes(item.id));

  return (
    <div className="fixed inset-y-3 right-3 z-40 w-[min(350px,92vw)] bg-[#141720]/96 border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-white pointer-events-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div>
          <h2 className="font-display text-base font-bold text-[#fde68a]">Style Divyanshu</h2>
          <p className="text-[11px] text-white/60">Live 3D preview updates immediately</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Customization"
          className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto slim-scroll p-4 space-y-5">
        {/* Outfit style */}
        <section>
          <h3 className="text-xs font-semibold text-white/75 mb-2">Modern Indian Outfit</h3>
          <div className="grid grid-cols-2 gap-2">
            {OUTFIT_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => onChange({ ...customization, outfit: o.id })}
                className={`p-2.5 rounded-xl text-left border transition-colors cursor-pointer ${
                  customization.outfit === o.id
                    ? 'bg-[#be185d]/35 border-[#f5b942] text-white'
                    : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10'
                }`}
              >
                <div className="text-xs font-semibold whitespace-nowrap truncate">{o.label}</div>
                <div className="text-[10px] text-white/55 truncate">{o.desc}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Color palette */}
        <section>
          <h3 className="text-xs font-semibold text-white/75 mb-2">Outfit Color Theme</h3>
          <div className="grid grid-cols-4 gap-2">
            {OUTFIT_PALETTES.map((p) => {
              const active = customization.primaryColor === p.primary;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => onChange({ ...customization, primaryColor: p.primary, accentColor: p.accent })}
                  className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-colors cursor-pointer ${
                    active ? 'border-[#f5b942] bg-white/10' : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center">
                    <span className="w-5 h-5 rounded-full border border-white/30" style={{ backgroundColor: p.primary }} />
                    <span className="w-3.5 h-3.5 -ml-1.5 rounded-full border border-white/40" style={{ backgroundColor: p.accent }} />
                  </div>
                  <span className="text-[10px] text-white/80 truncate w-full text-center">{p.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Hairstyle */}
        <section>
          <h3 className="text-xs font-semibold text-white/75 mb-2">Hairstyle</h3>
          <div className="grid grid-cols-2 gap-2">
            {HAIR_OPTIONS.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onChange({ ...customization, hairStyle: h.id })}
                className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  customization.hairStyle === h.id
                    ? 'bg-[#f5b942] text-[#141720] border-[#f5b942] font-semibold'
                    : 'bg-white/5 text-white/80 border-white/10 hover:bg-white/10'
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
        </section>

        {/* Hair color */}
        <section>
          <h3 className="text-xs font-semibold text-white/75 mb-2">Hair Shade</h3>
          <div className="flex items-center gap-2">
            {HAIR_COLORS.map((hc) => (
              <button
                key={hc.label}
                type="button"
                onClick={() => onChange({ ...customization, hairColor: hc.color })}
                title={hc.label}
                className={`flex-1 py-2 rounded-lg border flex flex-col items-center gap-1 cursor-pointer ${
                  customization.hairColor === hc.color ? 'border-[#f5b942] bg-white/10' : 'border-white/10 bg-white/5'
                }`}
              >
                <span className="w-5 h-5 rounded-full border border-white/30" style={{ backgroundColor: hc.color }} />
                <span className="text-[10px] text-white/70">{hc.label.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Skin tone */}
        <section>
          <h3 className="text-xs font-semibold text-white/75 mb-2">Skin Tone</h3>
          <div className="flex items-center gap-2">
            {SKIN_TONES.map((st) => (
              <button
                key={st.label}
                type="button"
                onClick={() => onChange({ ...customization, skinTone: st.color })}
                title={st.label}
                className={`flex-1 h-10 rounded-lg border-2 transition-transform active:scale-95 cursor-pointer ${
                  customization.skinTone === st.color ? 'border-[#f5b942] scale-105' : 'border-white/20'
                }`}
                style={{ backgroundColor: st.color }}
              />
            ))}
          </div>
        </section>

        {/* Quick owned footwear */}
        <section>
          <h3 className="text-xs font-semibold text-white/75 mb-2">Owned DD Footwear ({ownedFootwear.length})</h3>
          <div className="space-y-1.5">
            {ownedFootwear.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onEquipFootwear(item.id)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-4 h-4 rounded border border-white/30 shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-xs font-medium truncate">{item.name}</span>
                </div>
                <span className="text-[10px] text-[#fde68a] capitalize shrink-0">{item.category}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
