import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import React from 'react';

interface LiquidCardProps {
  children: React.ReactNode;
  className?: string;
}

export const LiquidCard: React.FC<LiquidCardProps> = ({ children, className = "" }) => (
  <div className={`liquid-card bg-dracula-current/40 border-dracula-purple/30 ${className}`}>
    <div className="liquid-glass-highlight" />
    <div className="relative z-10">{children}</div>
  </div>
);

interface LiquidButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'selected' | 'correct' | 'wrong';
  className?: string;
}

export const LiquidButton: React.FC<LiquidButtonProps> = ({ 
  children, 
  variant = 'default', 
  className = "", 
  ...props 
}) => (
  <button 
    className={`liquid-button liquid-button-${variant} ${className}`}
    {...props}
  >
    <div className="liquid-glass-highlight" />
    <div className="relative z-10">{children}</div>
  </button>
);

interface ProgressBar3DProps {
  progress: number; // 0 to 100
  color?: string;
}

export const ProgressBar3D: React.FC<ProgressBar3DProps> = ({ progress, color }) => (
  <div className="liquid-progress-container bg-dracula-current/50">
    <motion.div 
      className="liquid-progress-bar"
      initial={{ width: 0 }}
      animate={{ width: `${progress}%` }}
      style={color ? { background: color } : { background: 'var(--color-dracula-purple)' }}
    />
  </div>
);

interface LiquidModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const LiquidModal: React.FC<LiquidModalProps> = ({ isOpen, onClose, title, children }) => (
  <AnimatePresence>
    {isOpen && (
      <div 
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-dracula-bg/80 backdrop-blur-md cursor-pointer"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="w-full max-w-lg cursor-default"
          onClick={(e) => e.stopPropagation()}
        >
          <LiquidCard className="p-6 md:p-8 relative border-dracula-purple/50 bg-dracula-bg shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl md:text-2xl font-black text-dracula-purple italic tracking-tighter uppercase">{title}</h3>
              <button onClick={onClose} className="p-2 hover:bg-dracula-current rounded-full transition-colors">
                <X className="w-6 h-6 text-dracula-pink" />
              </button>
            </div>
            <div className="text-dracula-foreground">
              {children}
            </div>
          </LiquidCard>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

interface LiquidLoadingOverlayProps {
  isLoading: boolean;
  actionName: string;
}

export const LiquidLoadingOverlay: React.FC<LiquidLoadingOverlayProps> = ({ isLoading, actionName }) => (
  <AnimatePresence>
    {isLoading && (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-[100] bg-dracula-bg/80 backdrop-blur-sm flex flex-col items-center justify-center gap-6"
      >
        <div className="w-64 h-3 bg-dracula-current rounded-full overflow-hidden border border-dracula-purple/20 shadow-inner">
          <motion.div 
            className="h-full bg-dracula-purple shadow-[0_0_15px_rgba(189,147,249,0.5)]"
            initial={{ width: '0%' }}
            animate={{ width: ['0%', '100%'] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        <div className="text-center space-y-2">
          <p className="text-dracula-purple font-black italic uppercase tracking-[0.3em] text-sm animate-pulse">
            {actionName}
          </p>
          <p className="text-[10px] text-dracula-comment font-bold uppercase tracking-widest">Aguarde um momento...</p>
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);
