import { X, Clock, Target, Timer, Settings, Trophy } from 'lucide-react';
import React from 'react';
import { GameConfig } from '../types';
import { LiquidButton, LiquidCard, ProgressBar3D } from './LiquidUI';

interface SettingsPanelProps {
  config: GameConfig;
  setConfig: (config: GameConfig) => void;
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ config, setConfig, onClose }) => {
  const handleChange = (field: keyof GameConfig, value: number) => {
    setConfig({ ...config, [field]: value });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dracula-bg/80 backdrop-blur-md">
      <LiquidCard className="w-full max-w-md p-6 md:p-10 space-y-10 border-dracula-purple/30 bg-dracula-bg shadow-2xl overflow-hidden">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-3">
            <Settings className="w-6 h-6 text-dracula-purple" />
            <h2 className="text-2xl md:text-3xl font-black text-dracula-purple italic tracking-tighter uppercase">CONFIGURAÇÕES</h2>
          </div>
          <LiquidButton onClick={onClose} className="p-2 border-dracula-purple/20 hover:border-dracula-purple">
            <X className="w-6 h-6 text-dracula-purple" />
          </LiquidButton>
        </div>

        <div className="space-y-10">
          <div className="space-y-4">
            <div className="flex justify-between items-center px-1">
              <label className="liquid-label flex items-center gap-2 mb-0">
                <Timer className="w-4 h-4" /> Tempo por Pergunta
              </label>
              <span className="font-black text-dracula-purple text-lg">{config.timePerQuestion}s</span>
            </div>
            <div className="flex items-center gap-4">
              <input 
                type="range" 
                min="5" 
                max="60" 
                step="5"
                className="flex-1"
                value={config.timePerQuestion}
                onChange={e => handleChange('timePerQuestion', parseInt(e.target.value))}
              />
            </div>
            <ProgressBar3D progress={(config.timePerQuestion / 60) * 100} color="var(--color-dracula-purple)" />
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center px-1">
              <label className="liquid-label flex items-center gap-2 mb-0">
                <Clock className="w-4 h-4" /> Duração Total
              </label>
              <span className="font-black text-dracula-purple text-lg">{Math.floor(config.totalGameTime / 60)}m</span>
            </div>
            <div className="flex items-center gap-4">
              <input 
                type="range" 
                min="60" 
                max="600" 
                step="30"
                className="flex-1"
                value={config.totalGameTime}
                onChange={e => handleChange('totalGameTime', parseInt(e.target.value))}
              />
            </div>
            <ProgressBar3D progress={(config.totalGameTime / 600) * 100} color="var(--color-dracula-cyan)" />
          </div>
        </div>

        <LiquidButton onClick={onClose} className="w-full py-5 font-black text-dracula-purple text-xl border-dracula-purple/30 hover:border-dracula-purple bg-dracula-purple/5">
          SALVAR ALTERAÇÕES
        </LiquidButton>
      </LiquidCard>
    </div>
  );
};
