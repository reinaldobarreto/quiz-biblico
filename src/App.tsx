import { motion, AnimatePresence } from 'motion/react';
import { Settings, Play, Database, Trophy, XCircle, Sparkles, RotateCcw, BookOpen, ScrollText, Timer, Cpu, HelpCircle, User, Users, Lock } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { Question, GameConfig, GameStatus, AnswerHistory, Participant, ParticipantType } from './types';
import { INITIAL_QUESTIONS } from './constants';
import { LiquidButton, LiquidCard, LiquidModal, LiquidLoadingOverlay } from './components/LiquidUI';
import { AdminPanel } from './components/AdminPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { GameView } from './components/GameView';
import { ParticipantManager } from './components/ParticipantManager';
import { generateFinalScenarioImage } from './services/imageService';
import { supabase } from './lib/supabase';

export default function App() {
  const [status, setStatus] = useState<GameStatus>('idle');
  const [finishedPhase, setFinishedPhase] = useState<'score' | 'scenario'>('score');
  const [questions, setQuestions] = useState<Question[]>(INITIAL_QUESTIONS);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedParticipant, setSelectedParticipant] = useState<Participant | null>(null);
  const [showParticipantSelector, setShowParticipantSelector] = useState(false);
  const [showParticipantManager, setShowParticipantManager] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [pendingTarget, setPendingTarget] = useState<'admin' | 'participants' | 'settings' | null>(null);
  
  const [config, setConfig] = useState<GameConfig>({
    totalGameTime: 300, // 5 minutes
    timePerQuestion: 20
  });
  const [score, setScore] = useState(0);
  const [prize, setPrize] = useState(0);
  const [history, setHistory] = useState<AnswerHistory[]>([]);
  const [isDematerializing, setIsDematerializing] = useState(false);
  const [finalImageUrl, setFinalImageUrl] = useState<string | null>(null);
  const [finalVideoSequence, setFinalVideoSequence] = useState<string[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [gameId, setGameId] = useState(0);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Persistence
  // Fetch data from Supabase on mount
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // Fetch Questions
        const { data: qData } = await supabase
          .from('questions')
          .select('*')
          .order('created_at', { ascending: true });
        
        if (qData && qData.length > 0) {
          setQuestions(qData.map(q => ({
            id: q.id,
            text: q.text,
            options: q.options,
            correctAnswer: q.correct_answer
          })));
        }

        // Fetch Participants
        const { data: pData } = await supabase
          .from('participants')
          .select('*')
          .order('created_at', { ascending: false });

        if (pData) {
          setParticipants(pData.map(p => ({
            id: p.id,
            name: p.name,
            type: p.type as ParticipantType,
            members: p.members,
            createdAt: new Date(p.created_at).getTime()
          })));
        }
      } catch (err) {
        console.error('Erro ao carregar dados do Supabase:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleAdminLogin = () => {
    if (adminPassword === 'admin123') {
      setIsAdminLoggedIn(true);
      setShowLoginModal(false);
      setLoginError('');
      setAdminPassword('');
      
      // Navigate to pending target
      if (pendingTarget === 'admin') setStatus('admin');
      else if (pendingTarget === 'participants') setShowParticipantManager(true);
      else if (pendingTarget === 'settings') setShowSettings(true);
      setPendingTarget(null);
    } else {
      setLoginError('Senha incorreta!');
    }
  };

  const handleAdminAccess = (target: 'admin' | 'participants' | 'settings') => {
    if (isAdminLoggedIn) {
      if (target === 'admin') setStatus('admin');
      else if (target === 'participants') setShowParticipantManager(true);
      else if (target === 'settings') setShowSettings(true);
    } else {
      setShowLoginModal(true);
    }
  };

  const startGame = () => {
    if (questions.length === 0) {
      alert('Adicione algumas perguntas antes de começar!');
      return;
    }
    if (!selectedParticipant) {
      setShowParticipantSelector(true);
      return;
    }
    setScore(0);
    setPrize(0);
    setHistory([]);
    setFinishedPhase('score');
    setFinalImageUrl(null);
    setFinalVideoSequence([]);
    setCurrentVideoIndex(0);
    setIsGeneratingImage(false);
    setIsDematerializing(false);
    setGameId(prev => prev + 1);
    setStatus('playing');
  };

  // TV Remote Support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const focusableElements = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
      const elements = Array.from(document.querySelectorAll(focusableElements)) as HTMLElement[];
      const currentIndex = elements.indexOf(document.activeElement as HTMLElement);

      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        const nextIndex = (currentIndex + 1) % elements.length;
        elements[nextIndex]?.focus();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        const nextIndex = (currentIndex - 1 + elements.length) % elements.length;
        elements[nextIndex]?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const finishGame = async (finalScore: number, finalPrize: number, finalHistory: AnswerHistory[]) => {
    setScore(finalScore);
    setPrize(finalPrize);
    setHistory(finalHistory);
    setIsDematerializing(true);
    setFinishedPhase('score');
    
    // Set up paradise video sequence if max prize, otherwise use study image
    if (finalPrize === 1000000) {
      const paradiseVideos = [
        'https://storage.googleapis.com/generativeai-downloads/ais/paradise_1.mp4',
        'https://storage.googleapis.com/generativeai-downloads/ais/paradise_2.mp4',
        'https://storage.googleapis.com/generativeai-downloads/ais/paradise_3.mp4'
      ];
      setFinalVideoSequence(paradiseVideos);
      setCurrentVideoIndex(0);
      setFinalImageUrl(paradiseVideos[0]);
    } else {
      setFinalVideoSequence([]);
      setFinalImageUrl('https://storage.googleapis.com/generativeai-downloads/ais/estudo_pessoal.jpg');
    }

    // Wait for dematerialize animation
    setTimeout(() => {
      setStatus('finished');
      setIsDematerializing(false);
    }, 1500);
  };

  // End-game timers
  useEffect(() => {
    if (status === 'finished') {
      if (finishedPhase === 'score') {
        const timer = setTimeout(() => {
          setFinishedPhase('scenario');
        }, 10000); // 10 seconds (faster transition to photos)
        return () => clearTimeout(timer);
      } else if (finishedPhase === 'scenario') {
        const timer = setTimeout(() => {
          resetGame();
        }, 120000); // 2 minutes (stay longer on photos)
        return () => clearTimeout(timer);
      }
    }
  }, [status, finishedPhase]);

  const resetGame = () => {
    setStatus('idle');
    setScore(0);
    setPrize(0);
    setHistory([]);
    setFinishedPhase('score');
    setFinalImageUrl(null);
    setFinalVideoSequence([]);
    setCurrentVideoIndex(0);
    setIsGeneratingImage(false);
  };

  return (
    <div className="h-[100dvh] w-full relative overflow-y-auto bg-dracula-bg font-sans text-dracula-foreground custom-scrollbar">
      {/* Loading Overlay */}
      <LiquidLoadingOverlay isLoading={isLoading} actionName="Sincronizando com o Banco..." />

      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,_rgba(189,147,249,0.05)_0%,_transparent_50%)]" />
        <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_80%_80%,_rgba(255,121,198,0.05)_0%,_transparent_50%)]" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
      </div>

      <AnimatePresence mode="wait">
        {status === 'idle' && (
          <motion.div 
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative z-10 min-h-full flex items-center justify-center p-4"
          >
            <LiquidCard className="w-full max-w-2xl p-8 md:p-12 text-center border-dracula-purple/50 bg-dracula-current/20 shadow-2xl backdrop-blur-xl">
              <div className="mb-8 relative inline-block">
                <motion.div
                  animate={{ 
                    scale: [1, 1.05, 1],
                    rotate: [0, 1, 0, -1, 0]
                  }}
                  transition={{ duration: 4, repeat: Infinity }}
                >
                  <h1 className="text-5xl md:text-7xl font-black text-dracula-purple tracking-tighter italic leading-none drop-shadow-[0_0_15px_rgba(189,147,249,0.5)]">
                    QUIZ <span className="text-dracula-pink">BÍBLICO</span>
                  </h1>
                </motion.div>
                <div className="absolute -top-6 -right-6">
                  <Sparkles className="w-12 h-12 text-dracula-yellow animate-pulse" />
                </div>
              </div>
              
              <p className="text-xl text-dracula-comment font-bold mb-10 italic">
                "O conhecimento das Escrituras é o caminho para a sabedoria."
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
                <div className="p-4 rounded-2xl bg-dracula-bg/50 border border-dracula-purple/20 flex items-center gap-4">
                  <Timer className="w-8 h-8 text-dracula-cyan" />
                  <div className="text-left">
                    <p className="liquid-label mb-0">TEMPO TOTAL</p>
                    <p className="text-lg font-black text-dracula-foreground">{Math.floor(config.totalGameTime / 60)} MINUTOS</p>
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-dracula-bg/50 border border-dracula-purple/20 flex items-center gap-4">
                  <Trophy className="w-8 h-8 text-dracula-yellow" />
                  <div className="text-left">
                    <p className="liquid-label mb-0">PRÊMIO MÁXIMO</p>
                    <p className="text-lg font-black text-dracula-foreground">1.000.000 PONTOS</p>
                  </div>
                </div>
              </div>

                <div className="flex flex-col gap-4">
                  {selectedParticipant && (
                    <div className="p-3 rounded-2xl bg-dracula-purple/10 border border-dracula-purple/30 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-xl ${selectedParticipant.type === 'individual' ? 'bg-dracula-blue/20 text-dracula-blue' : 'bg-dracula-green/20 text-dracula-green'}`}>
                          {selectedParticipant.type === 'individual' ? <User className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                        </div>
                        <div className="text-left">
                          <p className="text-[10px] font-black text-dracula-comment uppercase tracking-widest leading-none">Pronto para Jogar</p>
                          <p className="text-sm font-black text-dracula-foreground uppercase italic">{selectedParticipant.name}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setSelectedParticipant(null)}
                        className="p-2 text-dracula-red hover:bg-dracula-red/10 rounded-lg transition-all"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <LiquidButton 
                    onClick={startGame}
                    className="w-full py-6 text-2xl font-black text-dracula-purple group relative overflow-hidden"
                  >
                    <span className="relative z-10 flex items-center justify-center gap-3">
                      {selectedParticipant ? 'INICIAR JORNADA' : 'ESCOLHER PARTICIPANTE'} <Cpu className="w-6 h-6 group-hover:rotate-12 transition-transform" />
                    </span>
                  </LiquidButton>
                  
                  <div className="flex flex-wrap gap-4">
                    <LiquidButton 
                      onClick={() => handleAdminAccess('admin')}
                      className="flex-1 py-4 text-dracula-comment font-bold border-dracula-comment/20 flex items-center justify-center gap-2"
                    >
                      <Database className="w-4 h-4" /> QUESTÕES
                    </LiquidButton>
                    <LiquidButton 
                      onClick={() => handleAdminAccess('participants')}
                      className="flex-1 py-4 text-dracula-comment font-bold border-dracula-comment/20 flex items-center justify-center gap-2"
                    >
                      <Users className="w-4 h-4" /> PARTICIPANTES
                    </LiquidButton>
                    <LiquidButton 
                      onClick={() => handleAdminAccess('settings')}
                      className="flex-1 py-4 text-dracula-comment font-bold border-dracula-comment/20 flex items-center justify-center gap-2"
                    >
                      <Settings className="w-4 h-4" /> AJUSTES
                    </LiquidButton>
                  </div>
                  
                  <div className="mt-8 pt-8 border-t border-dracula-purple/10 text-center">
                    <button 
                      onClick={() => setShowLoginModal(true)}
                      className="text-[10px] font-black text-dracula-comment uppercase tracking-widest hover:text-dracula-purple transition-colors flex items-center gap-2 mx-auto"
                    >
                      <Lock className="w-3 h-3" /> Painel Administrativo
                    </button>
                  </div>
                </div>
            </LiquidCard>
          </motion.div>
        )}

        {status === 'playing' && (
          <motion.div 
            key="playing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`relative z-10 min-h-full ${isDematerializing ? 'animate-dematerialize pointer-events-none' : ''}`}
          >
            <GameView 
              key={gameId}
              questions={questions} 
              config={config} 
              participant={selectedParticipant}
              onFinish={finishGame} 
            />
          </motion.div>
        )}

        {status === 'finished' && (
          <motion.div 
            key="finished"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative z-10 min-h-screen flex items-center justify-center p-4 bg-dracula-bg/60"
          >
            {/* Background Image based on score */}
            <div className="fixed inset-0 z-0 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.img 
                  key={score > 5 ? 'paradise' : 'library'}
                  initial={{ scale: 1.2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 0.4 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  transition={{ duration: 2.5, ease: "easeOut" }}
                  className="w-full h-full object-cover grayscale-[0.2] sepia-[0.1]"
                  src={score > 5 
                    ? "https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?auto=format&fit=crop&q=80&w=1920" // Heavenly Garden
                    : "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&q=80&w=1920" // Library Study
                  }
                  alt="Background"
                  referrerPolicy="no-referrer"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-dracula-bg/50 backdrop-blur-[4px]" />
              
              {/* Floating Particles/Light Effect */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,_rgba(189,147,249,0.1)_0%,_transparent_70%)] animate-pulse" />
              </div>
            </div>

            <AnimatePresence mode="wait">
              {finishedPhase === 'score' ? (
                <motion.div
                  key="score-screen"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.1 }}
                  className="w-full max-w-4xl"
                >
                  <LiquidCard className="w-full max-w-4xl p-8 md:p-12 text-center border-dracula-purple/50 bg-dracula-bg/80 shadow-2xl backdrop-blur-xl relative z-10 overflow-y-auto max-h-[90vh] custom-scrollbar">
                    <div className="absolute top-4 right-4 flex items-center gap-2 text-dracula-comment">
                      <Timer className="w-4 h-4 animate-pulse" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Próxima fase em 30s</span>
                    </div>

                    <div className="mb-8">
                      <Trophy className={`w-24 h-24 mx-auto mb-4 ${score > 5 ? 'text-dracula-yellow' : 'text-dracula-comment'} animate-bounce`} />
                      <h2 className="text-4xl md:text-6xl font-black text-dracula-purple tracking-tighter italic mb-2">
                        {score > 5 ? 'PARABÉNS!' : 'FIM DE JOGO'}
                      </h2>
                      <p className="text-xl text-dracula-foreground font-bold italic">
                        {score > 5 
                          ? 'Você alcançou um nível excelente de conhecimento!' 
                          : 'Continue estudando as Escrituras para melhorar seu desempenho.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                      <div className="p-6 rounded-3xl bg-dracula-current/40 border border-dracula-purple/30">
                        <p className="liquid-label mb-1">PONTUAÇÃO FINAL</p>
                        <p className="text-4xl font-black text-dracula-foreground">{prize.toLocaleString()}</p>
                      </div>
                      <div className="p-6 rounded-3xl bg-dracula-current/40 border border-dracula-purple/30">
                        <p className="liquid-label mb-1">ACERTOS</p>
                        <p className="text-4xl font-black text-dracula-foreground">{score} / {questions.length}</p>
                      </div>
                    </div>

                    {/* Question Summary */}
                    <div className="text-left mb-10 space-y-4">
                      <h3 className="text-xl font-black text-dracula-purple uppercase tracking-widest border-b border-dracula-purple/20 pb-2">Resumo da Partida</h3>
                      <div className="space-y-3">
                        {history.filter(h => !h.wasSkipped).map((h, i) => (
                          <div key={i} className="p-4 rounded-xl bg-dracula-bg/50 border border-dracula-current flex items-start gap-4">
                            <div className={`mt-1 p-1 rounded-full ${h.isCorrect ? 'bg-dracula-green/20 text-dracula-green' : 'bg-dracula-red/20 text-dracula-red'}`}>
                              {h.isCorrect ? <Sparkles className="w-4 h-4" /> : <HelpCircle className="w-4 h-4" />}
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-bold text-dracula-foreground leading-tight mb-1">{h.questionText}</p>
                              <div className="flex flex-wrap gap-2 text-[10px] font-black uppercase">
                                <span className={h.isCorrect ? 'text-dracula-green' : 'text-dracula-red'}>
                                  Sua: {h.selectedOption !== null ? String.fromCharCode(65 + h.selectedOption) : 'N/A'}
                                </span>
                                <span className="text-dracula-purple">Correta: {String.fromCharCode(65 + h.correctOption)}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <LiquidButton 
                        onClick={() => setFinishedPhase('scenario')}
                        className="flex-1 py-6 text-xl font-black text-dracula-purple flex items-center justify-center gap-2"
                      >
                        VER CENÁRIO FINAL <Sparkles className="w-5 h-5" />
                      </LiquidButton>
                      <LiquidButton 
                        onClick={resetGame}
                        className="flex-1 py-6 text-xl font-black text-dracula-comment"
                      >
                        VOLTAR AO INÍCIO
                      </LiquidButton>
                    </div>
                  </LiquidCard>
                </motion.div>
              ) : (
                <motion.div
                  key="scenario-screen"
                  initial={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.9, filter: 'blur(20px)' }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black"
                >
                  <div className="absolute top-4 right-4 z-[60] flex items-center gap-2 text-white/80 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
                    <Timer className="w-4 h-4 animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Retornando em 120s</span>
                  </div>

                  {prize === 1000000 ? (
                    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                      <AnimatePresence mode="wait">
                        {finalImageUrl?.endsWith('.mp4') ? (
                          <motion.video 
                            key={finalImageUrl}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 1 }}
                            autoPlay 
                            muted 
                            playsInline
                            onEnded={() => {
                              if (currentVideoIndex < finalVideoSequence.length - 1) {
                                const nextIdx = currentVideoIndex + 1;
                                setCurrentVideoIndex(nextIdx);
                                setFinalImageUrl(finalVideoSequence[nextIdx]);
                              } else {
                                setCurrentVideoIndex(0);
                                setFinalImageUrl(finalVideoSequence[0]);
                              }
                            }}
                            className="absolute inset-0 w-full h-full object-cover scale-110"
                          >
                            <source src={finalImageUrl} type="video/mp4" />
                          </motion.video>
                        ) : (
                          <motion.img 
                            key="paradise-fallback"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            src={finalImageUrl || `https://picsum.photos/seed/paradise-community-${Math.floor(Date.now() / 10000)}/1920/1080`} 
                            alt="Paraíso" 
                            className="absolute inset-0 w-full h-full object-cover scale-110 animate-slow-zoom"
                            referrerPolicy="no-referrer"
                          />
                        )}
                      </AnimatePresence>
                      <div className="absolute inset-0 bg-gradient-to-t from-dracula-bg via-transparent to-transparent opacity-60" />
                      <div className="relative z-10 text-center p-8 bg-white/10 backdrop-blur-md rounded-[3rem] border border-white/20 shadow-2xl max-w-3xl mx-4">
                        <Sparkles className="w-16 h-16 text-dracula-yellow mx-auto mb-6 animate-pulse" />
                        <h2 className="text-5xl md:text-6xl font-black text-white italic tracking-tighter uppercase mb-4 drop-shadow-lg">Paraíso Restaurado</h2>
                        <p className="text-xl md:text-2xl text-white/90 font-bold uppercase tracking-widest leading-relaxed">
                          Parabéns pela sua vitória magnífica! Sua dedicação ao estudo das Escrituras o recompensou com o prêmio máximo. Que esta visão do novo mundo fortaleça sua fé e o motive a continuar sua jornada espiritual com alegria!
                        </p>
                        <div className="mt-8 pt-8 border-t border-white/20 flex flex-col items-center gap-2">
                          <div className="flex -space-x-3">
                            {[1, 2, 3, 4, 5].map(i => (
                              <div key={i} className="w-10 h-10 rounded-full border-2 border-white bg-dracula-purple/30 flex items-center justify-center backdrop-blur-sm">
                                <User className="w-5 h-5 text-white" />
                              </div>
                            ))}
                          </div>
                          <p className="text-white/60 font-black uppercase tracking-widest text-xs">Vitória Máxima: {prize.toLocaleString()} Pontos</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                      <img 
                        src={finalImageUrl || `https://picsum.photos/seed/bible-study-room-group-${Math.floor(Date.now() / 30000) % 5}/1920/1080`} 
                        alt="Estudo" 
                        className="absolute inset-0 w-full h-full object-cover scale-110 animate-slow-zoom"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-dracula-bg via-transparent to-transparent opacity-60" />
                      <div className="relative z-10 text-center p-8 bg-dracula-bg/40 backdrop-blur-md rounded-[3rem] border border-dracula-purple/30 shadow-2xl max-w-2xl mx-4">
                        <BookOpen className="w-16 h-16 text-dracula-purple mx-auto mb-6 animate-pulse" />
                        <h2 className="text-4xl md:text-5xl font-black text-white italic tracking-tighter uppercase mb-4 drop-shadow-lg">Estudo Pessoal</h2>
                        <p className="text-lg md:text-xl text-white/90 font-bold uppercase tracking-widest leading-relaxed">
                          Não desanime! Cada passo em sua jornada de aprendizado bíblico é valioso e o aproxima da sabedoria plena. Continue estudando com dedicação e amor, pois o conhecimento espiritual é o maior tesouro que podemos cultivar. Estamos torcendo por você!
                        </p>
                        <div className="mt-8 pt-8 border-t border-white/10 flex flex-col items-center gap-2">
                          <p className="text-white/60 font-black uppercase tracking-widest text-xs">Pontuação Final: {prize.toLocaleString()} Pontos</p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-[60] flex flex-col md:flex-row gap-4">
                    <LiquidButton 
                      onClick={startGame}
                      className="px-12 py-4 text-white font-black uppercase tracking-[0.3em] bg-dracula-purple/40 hover:bg-dracula-purple/60 border-dracula-purple/50 shadow-[0_0_20px_rgba(189,147,249,0.3)]"
                    >
                      JOGAR NOVAMENTE
                    </LiquidButton>
                    <LiquidButton 
                      onClick={resetGame}
                      className="px-12 py-4 text-white font-black uppercase tracking-[0.3em] bg-white/10 hover:bg-white/20 border-white/30"
                    >
                      CONCLUIR JORNADA
                    </LiquidButton>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {status === 'admin' && (
          <AdminPanel 
            questions={questions} 
            setQuestions={setQuestions} 
            onClose={() => setStatus('idle')} 
          />
        )}

        {showSettings && (
          <SettingsPanel 
            config={config} 
            setConfig={setConfig} 
            onClose={() => setShowSettings(false)} 
          />
        )}

        {showParticipantManager && (
          <ParticipantManager
            participants={participants}
            setParticipants={setParticipants}
            onClose={() => setShowParticipantManager(false)}
          />
        )}

        <LiquidModal
          isOpen={showLoginModal}
          onClose={() => {
            setShowLoginModal(false);
            setLoginError('');
            setAdminPassword('');
          }}
          title="Acesso Administrativo"
        >
          <div className="space-y-6 py-4">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 bg-dracula-purple/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="w-8 h-8 text-dracula-purple" />
              </div>
              <p className="text-sm text-dracula-comment uppercase font-black tracking-widest">Área Restrita</p>
              <p className="text-xs text-dracula-comment/60">Digite a senha administrativa para continuar</p>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <input 
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdminLogin()}
                  placeholder="Senha de Acesso"
                  className="w-full bg-dracula-current/50 border border-dracula-purple/30 rounded-xl px-4 py-3 text-dracula-foreground placeholder:text-dracula-comment/40 focus:outline-none focus:border-dracula-purple transition-all"
                  autoFocus
                />
                {loginError && (
                  <p className="text-dracula-red text-[10px] font-black uppercase tracking-widest mt-2 ml-1 animate-pulse">
                    {loginError}
                  </p>
                )}
              </div>

              <LiquidButton 
                onClick={handleAdminLogin}
                className="w-full py-3 text-sm font-black uppercase tracking-widest"
              >
                Entrar no Painel
              </LiquidButton>
            </div>
            
            <div className="pt-4 border-t border-dracula-purple/10 text-center">
              <p className="text-[10px] text-dracula-comment/40 uppercase font-black tracking-widest">
                Dica: A senha padrão é admin123
              </p>
            </div>
          </div>
        </LiquidModal>

        {showParticipantSelector && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-dracula-bg/90 backdrop-blur-xl">
            <LiquidCard className="w-full max-w-2xl p-8 border-dracula-purple/50 bg-dracula-bg shadow-2xl">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-black text-dracula-purple italic tracking-tighter uppercase">Quem vai jogar?</h2>
                <button onClick={() => setShowParticipantSelector(false)} className="text-dracula-comment hover:text-dracula-red transition-colors">
                  <XCircle className="w-8 h-8" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar mb-8">
                {participants.map(p => (
                  <button 
                    key={p.id}
                    onClick={() => {
                      setSelectedParticipant(p);
                      setShowParticipantSelector(false);
                      // Auto start if coming from start button
                      setScore(0);
                      setPrize(0);
                      setHistory([]);
                      setIsDematerializing(false);
                      setStatus('playing');
                    }}
                    className="p-4 rounded-2xl border border-dracula-purple/20 bg-dracula-current/10 hover:border-dracula-purple hover:bg-dracula-purple/5 transition-all flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${p.type === 'individual' ? 'bg-dracula-blue/20 text-dracula-blue' : 'bg-dracula-green/20 text-dracula-green'}`}>
                        {p.type === 'individual' ? <User className="w-6 h-6" /> : <Users className="w-6 h-6" />}
                      </div>
                      <div className="text-left">
                        <p className="font-black text-dracula-foreground uppercase italic text-lg">{p.name}</p>
                        <p className="text-[10px] text-dracula-comment font-bold uppercase tracking-widest">
                          {p.type === 'individual' ? 'Individual' : `${p.members?.length} Integrantes`}
                        </p>
                      </div>
                    </div>
                    <Play className="w-6 h-6 text-dracula-purple opacity-0 group-hover:opacity-100 transition-all transform translate-x-4 group-hover:translate-x-0" />
                  </button>
                ))}
                {participants.length === 0 && (
                  <div className="py-12 text-center space-y-4 opacity-40">
                    <Users className="w-12 h-12 mx-auto text-dracula-comment" />
                    <p className="text-sm font-black uppercase tracking-widest">Nenhum participante cadastrado</p>
                    <LiquidButton onClick={() => { setShowParticipantSelector(false); setShowParticipantManager(true); }} className="mx-auto px-6 py-2 text-xs">
                      CADASTRAR AGORA
                    </LiquidButton>
                  </div>
                )}
              </div>
            </LiquidCard>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
