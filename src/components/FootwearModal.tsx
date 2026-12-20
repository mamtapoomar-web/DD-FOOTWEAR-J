import { useState } from 'react';
import { Check, ShoppingBag, X } from 'lucide-react';
import { FOOTWEAR_CATALOG, type FootwearCategory } from '../game/types';

interface FootwearModalProps {
  initialCategory?: FootwearCategory;
  ownedIds: string[];
  equippedId: string;
  wallet: number;
  onSelect: (itemId: string) => { ok: boolean; message: string };
  onClose: () => void;
}

const TABS: Array<{ id: FootwearCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'sneakers', label: 'Sneakers' },
  { id: 'shoes', label: 'Shoes' },
  { id: 'sandals', label: 'Sandals' },
  { id: 'slippers', label: 'Slippers' },
];

export function FootwearModal({
  initialCategory,
  ownedIds,
  equippedId,
  wallet,
  onSelect,
  onClose,
}: FootwearModalProps) {
  const [tab, setTab] = useState<FootwearCategory | 'all'>(initialCategory ?? 'all');
  const [notice, setNotice] = useState<string | null>(null);

  const items = tab === 'all' ? FOOTWEAR_CATALOG : FOOTWEAR_CATALOG.filter((i) => i.category === tab);

  const handleAction = (id: string) => {
    const res = onSelect(id);
    setNotice(res.message);
    window.setTimeout(() => setNotice(null), 2200);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/55 pointer-events-auto">
      <div className="w-[min(640px,95vw)] max-h-[88vh] bg-[#16121a] border border-[#f5b942]/35 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-white">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#260d18]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#fde68a]">DD FOOTWEAR</h2>
            <p className="text-xs text-white/70">Showroom Collection · Balance ₹{wallet.toLocaleString('en-IN')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Showroom Catalog"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-white/10 overflow-x-auto slim-scroll">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === t.id ? 'bg-[#f5b942] text-[#16121a]' : 'bg-white/5 text-white/75 hover:bg-white/12'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {notice && (
          <div className="px-5 py-2 text-xs font-semibold text-[#fde68a] bg-[#3b0f22] border-b border-white/10">
            {notice}
          </div>
        )}

        <div className="flex-1 overflow-y-auto slim-scroll p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((item) => {
            const owned = ownedIds.includes(item.id);
            const equipped = equippedId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between p-3.5 rounded-xl bg-white/5 border border-white/10 gap-3"
              >
                <div className="flex items-start gap-3">
                  {/* Stylized shoe swatch emblem */}
                  <div className="w-14 h-14 rounded-xl bg-[#0e0b12] border border-white/10 flex flex-col items-center justify-center shrink-0">
                    <span
                      className="w-8 h-3.5 rounded-t-md rounded-b-sm"
                      style={{ backgroundColor: item.color }}
                    />
                    <span
                      className="w-9 h-2 rounded-b-md -mt-0.5"
                      style={{ backgroundColor: item.soleColor }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-white truncate">{item.name}</h3>
                    </div>
                    <p className="text-[11px] text-white/55 capitalize">
                      {item.category} · {item.tag}
                    </p>
                    <p className="text-[11px] text-white/75 mt-1 leading-snug">{item.description}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <span className="font-mono-num text-sm font-bold text-[#fde68a]">
                    ₹{item.price.toLocaleString('en-IN')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAction(item.id)}
                    className={`h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      equipped
                        ? 'bg-emerald-600/30 border border-emerald-400/50 text-emerald-200'
                        : owned
                        ? 'bg-white/15 hover:bg-white/25 text-white'
                        : 'bg-[#be185d] hover:bg-[#9d174d] text-white'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Wearing
                      </>
                    ) : owned ? (
                      'Wear Now'
                    ) : (
                      <>
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Buy & Wear
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
