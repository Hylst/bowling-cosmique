import React from 'react';
import { Volume2, VolumeX, Eye, Keyboard, X, Sparkles, Music, Gamepad2 } from 'lucide-react';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  musicVolume: number;
  onMusicVolumeChange: (vol: number) => void;
  effectsVolume: number;
  onEffectsVolumeChange: (vol: number) => void;
  graphicsQuality: 'bas' | 'moyen' | 'eleve';
  onGraphicsQualityChange: (q: 'bas' | 'moyen' | 'eleve') => void;
  showKeyboardHints: boolean;
  onToggleKeyboardHints: () => void;
}

const SHORTCUTS: { keys: string; description: string }[] = [
  { keys: 'Espace', description: 'Démarrer/Bloquer le lancer (mode Jauge)' },
  { keys: 'C', description: 'Changer de caméra (Joueur/Boule/Tactique)' },
  { keys: 'F', description: 'Activer/Désactiver le plein écran' },
  { keys: 'M', description: 'Couper/Activer le son' },
  { keys: 'R', description: 'Réinitialiser les quilles (mode entraînement)' },
  { keys: '← →', description: 'Ajuster la position de départ' },
  { keys: '↑ ↓', description: 'Ajuster l\'angle de visée' },
  { keys: 'Q / D', description: 'Ajuster l\'effet (gauche/droite)' },
  { keys: '↑ ↓ (timed)', description: 'Ajuster la puissance' },
  { keys: 'Échap', description: 'Fermer les fenêtres ouvertes' },
];

export const Settings: React.FC<SettingsProps> = ({
  isOpen, onClose, isMuted, onToggleMute, musicVolume, onMusicVolumeChange, effectsVolume, onEffectsVolumeChange,
  graphicsQuality, onGraphicsQualityChange, showKeyboardHints, onToggleKeyboardHints
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-850">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-gradient-to-tr from-amber-500 to-yellow-500 rounded-xl text-slate-950 shadow-lg shadow-amber-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-black text-white uppercase">Paramètres du Jeu</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Fermer les paramètres" className="min-h-11 min-w-11 flex items-center justify-center p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Audio */}
          <section>
            <div className="flex items-center space-x-2 mb-3">
              <Music className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-extrabold uppercase tracking-widest text-slate-300">Audio</h3>
            </div>
            <div className="bg-slate-850 border border-slate-800 rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-300">Source sonore</span>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-pressed={!isMuted}
                  className={`min-h-11 flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                    isMuted ? 'bg-red-500/20 text-red-400 border border-red-500/40' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  }`}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{isMuted ? 'Muet' : 'Activée'}</span>
                </button>
              </div>
              <div>
                <div className="flex justify-between mb-1.5"><span className="text-xs text-slate-400">Volume Musique</span><span className="text-xs font-mono text-amber-400">{Math.round(musicVolume * 100)}%</span></div>
                <input type="range" min="0" max="100" value={musicVolume * 100} onChange={(e) => onMusicVolumeChange(parseInt(e.target.value) / 100)} className="touch-range w-full cursor-pointer" style={{ '--range-color': '#fbbf24' } as React.CSSProperties} aria-label="Volume musique" />
              </div>
              <div>
                <div className="flex justify-between mb-1.5"><span className="text-xs text-slate-400">Volume Effets (bruitages)</span><span className="text-xs font-mono text-amber-400">{Math.round(effectsVolume * 100)}%</span></div>
                <input type="range" min="0" max="100" value={effectsVolume * 100} onChange={(e) => onEffectsVolumeChange(parseInt(e.target.value) / 100)} className="touch-range w-full cursor-pointer" style={{ '--range-color': '#fbbf24' } as React.CSSProperties} aria-label="Volume des effets" />
              </div>
            </div>
          </section>

          {/* Graphismes */}
          <section>
            <div className="flex items-center space-x-2 mb-3">
              <Eye className="w-5 h-5 text-cyan-400" />
              <h3 className="text-sm font-extrabold uppercase tracking-widest text-slate-300">Graphismes</h3>
            </div>
            <div className="bg-slate-850 border border-slate-800 rounded-2xl p-4">
              <div className="grid grid-cols-3 gap-2">
                {(['bas', 'moyen', 'eleve'] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => onGraphicsQualityChange(q)}
                    className={`p-3 rounded-xl border text-xs font-bold uppercase transition-all ${
                      graphicsQuality === q ? 'bg-gradient-to-b from-amber-500 to-yellow-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-600'
                    }`}
                  >
                    {q === 'bas' ? 'Basique' : q === 'moyen' ? 'Moyen' : 'Élevé'}
                    <div className="text-[10px] mt-1 opacity-70">
                      {q === 'bas' && '30 fps / -'}
                      {q === 'moyen' && 'Particules'}
                      {q === 'eleve' && 'Tout actif'}
                    </div>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
                Le niveau Élevé active le bloom lumineux, les particules d'impact, la secousse de caméra, les reflets polis et les motifs de boule haute-fidélité.
              </p>
            </div>
          </section>

          {/* Affichage */}
          <section>
            <div className="flex items-center space-x-2 mb-3">
              <Gamepad2 className="w-5 h-5 text-rose-400" />
              <h3 className="text-sm font-extrabold uppercase tracking-widest text-slate-300">Affichage</h3>
            </div>
            <div className="bg-slate-850 border border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm text-slate-300 block">Afficher les raccourcis clavier</span>
                  <span className="text-[11px] text-slate-400">Affiche une fenêtre d'aide contextuelle</span>
                </div>
                <button
                  type="button"
                  onClick={onToggleKeyboardHints}
                  aria-label="Afficher les raccourcis clavier"
                  aria-pressed={showKeyboardHints}
                  className="min-h-11 min-w-11 flex items-center justify-center"
                >
                  <span className={`relative w-12 h-6 rounded-full transition-colors ${showKeyboardHints ? 'bg-amber-500' : 'bg-slate-700'}`}>
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${showKeyboardHints ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* Raccourcis clavier */}
          <section className="coarse-hidden">
            <div className="flex items-center space-x-2 mb-3">
              <Keyboard className="w-5 h-5 text-purple-400" />
              <h3 className="text-sm font-extrabold uppercase tracking-widest text-slate-300">Raccourcis Clavier</h3>
            </div>
            <div className="bg-slate-850 border border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SHORTCUTS.map((s) => (
                <div key={s.keys} className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">{s.description}</span>
                  <kbd className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-amber-400 font-mono font-bold text-[11px]">{s.keys}</kbd>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
