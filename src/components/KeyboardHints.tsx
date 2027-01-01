import React, { useState } from 'react';
import { Keyboard, ChevronUp, ChevronDown } from 'lucide-react';

interface KeyboardHintsProps {
  isVisible: boolean;
}

const HINTS: { keys: string; desc: string; category: string }[] = [
  { keys: 'Espace', desc: 'Démarrer / Bloquer le lancer', category: 'Jeu' },
  { keys: 'C', desc: 'Changer de caméra', category: 'Jeu' },
  { keys: 'F', desc: 'Plein écran', category: 'Jeu' },
  { keys: 'M', desc: 'Activer / Couper le son', category: 'Audio' },
  { keys: '← →', desc: 'Position départ', category: 'Visée' },
  { keys: '↑ ↓', desc: 'Angle de visée', category: 'Visée' },
  { keys: 'A / D', desc: 'Effet gauche / droit', category: 'Visée' },
  { keys: 'W / S', desc: 'Puissance (curseurs)', category: 'Visée' },
  { keys: 'Glisser piste', desc: 'Visée / position / effet tactile', category: 'Souris & tactile' },
  { keys: 'Molette', desc: 'Puissance (Shift = effet)', category: 'Souris & tactile' },
  { keys: 'Double-clic', desc: 'Lancer depuis la piste', category: 'Souris & tactile' },
  { keys: 'R', desc: 'Réinitialiser quilles', category: 'Entraînement' },
  { keys: 'Échap', desc: 'Fermer les fenêtres', category: 'Général' },
];

export const KeyboardHints: React.FC<KeyboardHintsProps> = ({ isVisible }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 z-30 animate-fade-in coarse-hidden">
      <div className="bg-slate-900/95 backdrop-blur-xl border border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-w-xs transition-all">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between p-3 bg-slate-850/80 hover:bg-slate-800 transition-colors"
        >
          <div className="flex items-center space-x-2">
            <div className="p-1.5 bg-amber-500/20 rounded-lg">
              <Keyboard className="w-4 h-4 text-amber-400" />
            </div>
            <span className="text-xs font-extrabold text-white uppercase tracking-wider">Raccourcis</span>
          </div>
          {isExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
        </button>

        {isExpanded && (
          <div className="p-3 space-y-2 max-h-72 overflow-y-auto">
            {Object.entries(
              HINTS.reduce<Record<string, { keys: string; desc: string }[]>>((acc, h) => {
                if (!acc[h.category]) acc[h.category] = [];
                acc[h.category].push({ keys: h.keys, desc: h.desc });
                return acc;
              }, {})
            ).map(([category, hints]) => (
              <div key={category}>
                <div className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1.5">{category}</div>
                <div className="space-y-1">
                  {hints.map((h) => (
                    <div key={h.keys} className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">{h.desc}</span>
                      <kbd className="px-1.5 py-0.5 bg-slate-900 border border-slate-700 rounded text-amber-400 font-mono font-bold text-[10px]">{h.keys}</kbd>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
