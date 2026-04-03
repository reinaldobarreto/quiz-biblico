import { motion, AnimatePresence } from 'motion/react';
import { 
  Timer, Trophy, Cpu, GraduationCap, Layers, FastForward, HelpCircle, User,
  Heart, Diamond, Club, Spade, Sparkles, Users, XCircle
} from 'lucide-react';
import React, { useState, useEffect, useCallback } from 'react';
import { Question, GameConfig, Lifelines, AnswerHistory, GameViewProps } from '../types';
import { LiquidButton, LiquidCard, ProgressBar3D, LiquidModal } from './LiquidUI';

export const GameView: React.FC<GameViewProps> = ({ questions, config, participant, onFinish }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [prize, setPrize] = useState(0);
  const [timeLeft, setTimeLeft] = useState(config.timePerQuestion);
  const [totalTimeLeft, setTotalTimeLeft] = useState(config.totalGameTime);
  const [presenterMsg, setPresenterMsg] = useState('Bem-vindo ao Quiz Bíblico!');
  const [presenterReaction, setPresenterReaction] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [lastClickTime, setLastClickTime] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [history, setHistory] = useState<AnswerHistory[]>([]);
  
  // Lifelines State
  const [lifelines, setLifelines] = useState<Lifelines>({
    skips: 3,
    cards: true,
    students: true,
    audience: true
  });
  const [removedOptions, setRemovedOptions] = useState<number[]>([]);
  const [activeModal, setActiveModal] = useState<'cards' | 'students' | 'audience' | null>(null);
  const [modalData, setModalData] = useState<any>([]);

  // Audio Helper
  const playSound = useCallback((url: string) => {
    const audio = new Audio(url);
    audio.volume = 0.5;
    audio.play().catch(() => {});
  }, []);

  const SOUNDS = {
    SUSPENSE: 'https://www.soundjay.com/misc/sounds/heartbeat-01.mp3',
    CORRECT: 'https://www.soundjay.com/human/sounds/applause-01.mp3',
    WRONG: 'https://www.soundjay.com/misc/sounds/fail-trombone-01.mp3',
    GONG: 'https://www.soundjay.com/misc/sounds/gong-01.mp3'
  };

  const isLastQuestion = currentIdx === questions.length - 1;
  const currentQuestion = questions[currentIdx];

  const PRIZES = Array.from({ length: questions.length }, (_, i) => {
    if (i === questions.length - 1) return 1000000;
    const step = 1000000 / questions.length;
    return Math.floor((i + 1) * step / 1000) * 1000;
  });

  const PrizeLadder = () => (
    <div className="flex flex-col-reverse gap-1 h-full py-2">
      {PRIZES.map((p, i) => {
        const isCurrent = i === currentIdx;
        const isPassed = i < currentIdx;
        return (
          <div 
            key={i} 
            className={`flex items-center gap-2 px-3 py-1 rounded-lg transition-all duration-500 ${
              isCurrent ? 'bg-dracula-purple text-dracula-bg scale-105 shadow-lg z-10' : 
              isPassed ? 'bg-dracula-green/20 text-dracula-green opacity-50' : 
              'bg-dracula-current/50 text-dracula-comment'
            }`}
          >
            <span className="text-[10px] font-black w-4">{i + 1}</span>
            <span className="text-xs font-bold flex-1">{p.toLocaleString()} PONTOS</span>
            {isCurrent && <Sparkles className="w-3 h-3 animate-pulse" />}
          </div>
        );
      })}
    </div>
  );

  const nextQuestion = useCallback(() => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx(prev => prev + 1);
      setSelectedIdx(null);
      setRemovedOptions([]);
      setTimeLeft(config.timePerQuestion);
      setPresenterMsg('Carregando próxima questão...');
      setPresenterReaction('idle');
      setIsTransitioning(false);
      setShowResult(false);
    } else {
      onFinish(score, prize, history);
    }
  }, [currentIdx, questions.length, config.timePerQuestion, onFinish, score, prize, history]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Question Timer
  useEffect(() => {
    if (timeLeft <= 0 && !isTransitioning) {
      setIsTransitioning(true);
      playSound(SOUNDS.GONG);
      setPresenterMsg('O tempo acabou! Vamos para a próxima.');
      
      // Record in history as skipped
      setHistory(prev => [...prev, {
        questionId: currentQuestion.id,
        questionText: currentQuestion.text,
        selectedOption: null,
        correctOption: currentQuestion.correctAnswer,
        isCorrect: false,
        wasSkipped: true
      }]);

      setTimeout(nextQuestion, 2000);
      return;
    }
    
    if (timeLeft > 0 && !isTransitioning) {
      const interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
        playSound(SOUNDS.SUSPENSE);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [timeLeft, nextQuestion, isTransitioning, playSound, SOUNDS.GONG, SOUNDS.SUSPENSE, currentQuestion]);

  // Total Game Timer
  useEffect(() => {
    if (totalTimeLeft <= 0) {
      playSound(SOUNDS.GONG);
      setPresenterMsg('O tempo total acabou. Vamos ver seu resultado!');
      onFinish(score, prize, history);
      return;
    }
    
    if (!isTransitioning) {
      const timer = setInterval(() => setTotalTimeLeft(prev => prev - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [totalTimeLeft, onFinish, score, prize, history, playSound, SOUNDS.GONG, isTransitioning]);

  const handleOptionClick = (idx: number) => {
    if (removedOptions.includes(idx) || isTransitioning) return;
    const now = Date.now();
    if (selectedIdx === idx && now - lastClickTime < 800) {
      confirmAnswer(idx);
    } else {
      setSelectedIdx(idx);
      setLastClickTime(now);
      setPresenterMsg(`Você escolheu a alternativa ${String.fromCharCode(65 + idx)}. Toque novamente para confirmar.`);
    }
  };

  const confirmAnswer = (idx: number) => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setShowResult(true);

    const isCorrect = idx === currentQuestion.correctAnswer;
    
    const newHistoryItem = {
      questionId: currentQuestion.id,
      questionText: currentQuestion.text,
      selectedOption: idx,
      correctOption: currentQuestion.correctAnswer,
      isCorrect,
      wasSkipped: false
    };

    setHistory(prev => [...prev, newHistoryItem]);

    if (isCorrect) {
      const newScore = score + 1;
      const newPrize = PRIZES[currentIdx];
      
      setScore(newScore);
      setPrize(newPrize);
      setPresenterMsg(`Resposta correta! Você ganhou ${newPrize.toLocaleString()} pontos!`);
      setPresenterReaction('correct');
      playSound(SOUNDS.CORRECT);
      
      setTimeout(() => {
        if (currentIdx < questions.length - 1) {
          setCurrentIdx(prev => prev + 1);
          setSelectedIdx(null);
          setRemovedOptions([]);
          setTimeLeft(config.timePerQuestion);
          setPresenterMsg('Carregando próxima questão...');
          setPresenterReaction('idle');
          setIsTransitioning(false);
          setShowResult(false);
        } else {
          onFinish(newScore, newPrize, [...history, newHistoryItem]);
        }
      }, 3000);
    } else {
      const finalPrize = Math.floor(prize / 2);
      setPresenterMsg(`Que pena! Você errou. A resposta correta era a alternativa ${String.fromCharCode(65 + currentQuestion.correctAnswer)}.`);
      setPresenterReaction('wrong');
      playSound(SOUNDS.WRONG);
      
      setTimeout(() => {
        if (currentIdx < questions.length - 1) {
          setCurrentIdx(prev => prev + 1);
          setSelectedIdx(null);
          setRemovedOptions([]);
          setTimeLeft(config.timePerQuestion);
          setPresenterMsg('Vamos para a próxima questão. Não desanime!');
          setPresenterReaction('idle');
          setIsTransitioning(false);
          setShowResult(false);
          setPrize(finalPrize); // Apply penalty but continue
        } else {
          onFinish(score, finalPrize, [...history, newHistoryItem]);
        }
      }, 4000);
    }
  };

  const getOptionVariant = (idx: number) => {
    if (showResult) {
      if (idx === currentQuestion.correctAnswer) return 'correct';
      if (selectedIdx === idx && idx !== currentQuestion.correctAnswer) return 'wrong';
    }
    if (selectedIdx === idx) return 'selected';
    return 'default';
  };

  // Lifeline Actions
  const handleSkip = () => {
    if (lifelines.skips > 0 && !isTransitioning) {
      setLifelines(prev => ({ ...prev, skips: prev.skips - 1 }));
      setPresenterMsg('Pulo aceito! Vamos para a próxima pergunta.');
      setIsTransitioning(true);
      setTimeout(nextQuestion, 1000);
    }
  };

  const handleCards = () => {
    if (!lifelines.cards || isLastQuestion || isTransitioning) return;
    const suits = [
      { icon: Heart, color: 'text-dracula-red' },
      { icon: Diamond, color: 'text-dracula-red' },
      { icon: Club, color: 'text-dracula-bg' },
      { icon: Spade, color: 'text-dracula-bg' }
    ];
    
    const cards = [
      { id: 0, value: 0, label: 'K', name: 'Rei', revealed: false, suit: suits[0] },
      { id: 1, value: 1, label: 'A', name: 'Ás', revealed: false, suit: suits[1] },
      { id: 2, value: 2, label: '2', name: '2', revealed: false, suit: suits[2] },
      { id: 3, value: 3, label: '3', name: '3', revealed: false, suit: suits[3] }
    ].sort(() => Math.random() - 0.5);
    
    setModalData({ cards, selected: null });
    setActiveModal('cards');
    setPresenterMsg('Escolha uma das cartas viradas. A sorte está lançada!');
  };

  const revealCard = (cardId: number) => {
    if (modalData?.selected !== null) return;
    const card = modalData.cards.find((c: any) => c.id === cardId);
    const drawn = card.value;
    const wrongIndices = currentQuestion.options
      .map((_, i) => i)
      .filter(i => i !== currentQuestion.correctAnswer);
    
    for (let i = wrongIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
    }
    
    const toRemove = wrongIndices.slice(0, drawn);
    setRemovedOptions(toRemove);
    setLifelines(prev => ({ ...prev, cards: false }));
    setModalData({ 
      ...modalData, 
      selected: cardId,
      cards: modalData.cards.map((c: any) => ({ ...c, revealed: true })),
      removed: toRemove.length 
    });
    setPresenterMsg(`A carta ${card.name} removeu ${toRemove.length} opções erradas!`);
  };

  const handleStudents = () => {
    if (!lifelines.students || isLastQuestion || isTransitioning) return;
    const opinions = [0, 1, 2].map(() => {
      const isCorrect = Math.random() < 0.7;
      if (isCorrect) return currentQuestion.correctAnswer;
      const wrongOptions = currentQuestion.options
        .map((_, i) => i)
        .filter(i => i !== currentQuestion.correctAnswer);
      return wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
    });
    setModalData(opinions);
    setLifelines(prev => ({ ...prev, students: false }));
    setActiveModal('students');
    setPresenterMsg('Os universitários deram suas opiniões individuais!');
  };

  const handleAudience = () => {
    if (!lifelines.audience || isLastQuestion || isTransitioning) return;
    const isCorrectMajority = Math.random() < 0.65;
    const votes = [0, 0, 0, 0];
    const totalVotes = 100;
    if (isCorrectMajority) {
      const majorityVotes = Math.floor(Math.random() * 20) + 40;
      votes[currentQuestion.correctAnswer] = majorityVotes;
      let remaining = totalVotes - majorityVotes;
      for (let i = 0; i < 4; i++) {
        if (i === currentQuestion.correctAnswer) continue;
        const v = Math.floor(Math.random() * (remaining / 2));
        votes[i] = v;
        remaining -= v;
      }
      const lastIdx = [0, 1, 2, 3].filter(i => i !== currentQuestion.correctAnswer)[0];
      votes[lastIdx] += remaining;
    } else {
      const wrongIndices = [0, 1, 2, 3].filter(i => i !== currentQuestion.correctAnswer);
      const wrongMajorityIdx = wrongIndices[Math.floor(Math.random() * wrongIndices.length)];
      const majorityVotes = Math.floor(Math.random() * 20) + 40;
      votes[wrongMajorityIdx] = majorityVotes;
      let remaining = totalVotes - majorityVotes;
      for (let i = 0; i < 4; i++) {
        if (i === wrongMajorityIdx) continue;
        const v = Math.floor(Math.random() * (remaining / 2));
        votes[i] = v;
        remaining -= v;
      }
      votes[currentQuestion.correctAnswer] += remaining;
    }
    setModalData(votes);
    setLifelines(prev => ({ ...prev, audience: false }));
    setActiveModal('audience');
    setPresenterMsg('O auditório levantou as placas! Veja a opinião do povo.');
  };

  return (
    <div className="min-h-full flex flex-col w-full max-w-[1600px] mx-auto bg-dracula-bg text-dracula-foreground p-1 md:p-4 lg:p-6 custom-scrollbar relative">
      {/* Participant HUD - Discreet Top Bar */}
      <motion.div 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="absolute top-0 left-0 right-0 z-40 flex justify-center pointer-events-none"
      >
        <div className="bg-dracula-bg/60 backdrop-blur-md border-x border-b border-dracula-purple/20 px-6 py-1.5 rounded-b-3xl flex items-center gap-4 shadow-2xl pointer-events-auto">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg ${participant?.type === 'individual' ? 'bg-dracula-blue/20 text-dracula-blue' : 'bg-dracula-green/20 text-dracula-green'}`}>
              {participant?.type === 'individual' ? <User className="w-3 h-3" /> : <Users className="w-3 h-3" />}
            </div>
            <div className="flex flex-col">
              <span className="text-[8px] font-black text-dracula-comment uppercase tracking-widest leading-none">Participante</span>
              <span className="text-[11px] font-black text-dracula-foreground uppercase italic tracking-tighter leading-tight truncate max-w-[120px] md:max-w-[200px]">
                {participant?.name || 'Visitante'}
              </span>
            </div>
          </div>
          
          {participant?.type === 'group' && participant.members && (
            <div className="hidden sm:flex items-center gap-2 border-l border-dracula-purple/10 pl-4">
              <div className="flex -space-x-2">
                {participant.members.slice(0, 3).map((_, i) => (
                  <div key={i} className="w-5 h-5 rounded-full bg-dracula-purple/20 border border-dracula-bg flex items-center justify-center">
                    <User className="w-2.5 h-2.5 text-dracula-purple" />
                  </div>
                ))}
                {participant.members.length > 3 && (
                  <div className="w-5 h-5 rounded-full bg-dracula-current border border-dracula-bg flex items-center justify-center">
                    <span className="text-[7px] font-black text-dracula-purple">+{participant.members.length - 3}</span>
                  </div>
                )}
              </div>
              <span className="text-[8px] font-bold text-dracula-comment uppercase tracking-widest">Equipe Ativa</span>
            </div>
          )}
        </div>
      </motion.div>

      <div className="flex-1 flex flex-col gap-2 md:gap-4">
        
        {/* Top Header */}
        <div className="flex flex-col gap-1.5 shrink-0 bg-dracula-current/40 backdrop-blur-md p-2 md:p-4 rounded-xl md:rounded-3xl border border-dracula-purple/20 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h1 className="text-base md:text-3xl font-black text-dracula-purple tracking-tighter italic leading-none">
                QUIZ <span className="text-dracula-pink">BÍBLICO</span>
              </h1>
              
              <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-dracula-bg/50 rounded-xl border border-dracula-purple/20">
                <Timer className="w-4 h-4 text-dracula-cyan" />
                <span className="font-mono text-sm md:text-lg font-black text-dracula-foreground">{formatTime(totalTimeLeft)}</span>
              </div>
            </div>

            {/* Lifelines */}
            <div className="flex gap-1 md:gap-2">
              {[
                { id: 'skips', icon: FastForward, label: lifelines.skips.toString(), color: 'text-dracula-purple', action: handleSkip, disabled: lifelines.skips === 0 },
                { id: 'cards', icon: Layers, label: 'Cartas', color: 'text-dracula-pink', action: handleCards, disabled: !lifelines.cards },
                { id: 'students', icon: GraduationCap, label: 'Univ.', color: 'text-dracula-green', action: handleStudents, disabled: !lifelines.students },
                { id: 'audience', icon: User, label: 'Placas', color: 'text-dracula-orange', action: handleAudience, disabled: !lifelines.audience || isLastQuestion }
              ].map((item) => (
                <button 
                  key={item.id}
                  onClick={item.action} 
                  disabled={item.disabled}
                  className={`flex flex-col items-center justify-center w-9 h-9 md:w-14 md:h-14 rounded-lg md:rounded-2xl border-2 transition-all ${
                    item.disabled 
                      ? 'bg-dracula-bg/50 border-dracula-current opacity-30 grayscale' 
                      : 'bg-dracula-bg border-dracula-purple/20 hover:border-dracula-purple hover:scale-105 shadow-sm'
                  }`}
                >
                  <item.icon className={`w-3.5 h-3.5 md:w-6 md:h-6 ${item.color}`} />
                  <span className="text-[6px] md:text-[8px] font-black uppercase mt-0.5">{item.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 px-2 py-0.5 md:px-3 md:py-1 bg-dracula-current/40 rounded-lg md:rounded-xl border border-dracula-purple/20">
              <Trophy className="w-3.5 h-3.5 text-dracula-yellow" />
              <div className="flex flex-col">
                <span className="liquid-label mb-0 text-[7px] md:text-[9px]">PONTOS</span>
                <span className="font-black text-xs md:text-lg text-dracula-foreground leading-none">{prize.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1 border-t border-dracula-purple/10">
            <div className="flex-1">
              <p className="text-[9px] md:text-xs text-dracula-comment font-bold italic leading-tight line-clamp-1">
                "{presenterMsg}"
              </p>
            </div>
            <div className="w-20 md:w-48 space-y-0.5 md:space-y-1">
              <div className="flex justify-between items-center">
                <span className="liquid-label mb-0 text-[7px] md:text-[9px]">TEMPO</span>
                <span className="font-black text-[7px] md:text-[9px] text-dracula-foreground">{timeLeft}S</span>
              </div>
              <ProgressBar3D 
                progress={(timeLeft / config.timePerQuestion) * 100} 
                color={timeLeft < 10 ? 'var(--color-dracula-red)' : 'var(--color-dracula-purple)'}
              />
            </div>
          </div>
        </div>

        {/* Main Game Area */}
        <div className="flex-1 flex flex-col lg:flex-row gap-2 md:gap-4 min-h-0">
          
          {/* Left: Prize Ladder */}
          <div className="hidden lg:block w-48 shrink-0 bg-dracula-current/20 rounded-3xl border border-dracula-purple/10 p-2 overflow-hidden">
            <div className="h-full overflow-y-auto custom-scrollbar">
              <PrizeLadder />
            </div>
          </div>

          {/* Center: Question & Options */}
          <div className="flex-1 flex flex-col gap-2 md:gap-4 min-h-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentIdx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex-1 flex flex-col gap-2 md:gap-4 min-h-0"
              >
                <LiquidCard className="flex-[0.25] md:flex-[0.4] flex flex-col items-center justify-center p-4 md:p-10 text-center border-dracula-purple/30 bg-dracula-current/20 shadow-xl relative overflow-hidden min-h-[100px] md:min-h-[140px]">
                  <div className="mb-2 md:mb-6">
                    <span className="px-2 py-1 md:px-4 md:py-1.5 bg-dracula-purple text-dracula-bg text-[8px] md:text-[12px] font-black rounded-full uppercase tracking-widest shadow-lg">
                      PERGUNTA {currentIdx + 1}
                    </span>
                  </div>
                  <h2 className="text-base md:text-3xl lg:text-4xl font-black text-dracula-foreground leading-tight max-w-4xl px-2">
                    {currentQuestion.text}
                  </h2>
                </LiquidCard>

                <div className="flex-[0.75] md:flex-[0.6] grid grid-cols-1 md:grid-cols-2 gap-1.5 md:gap-4">
                  {currentQuestion.options.map((opt, idx) => {
                    const isRemoved = removedOptions.includes(idx);
                    const variant = getOptionVariant(idx);
                    return (
                      <LiquidButton
                        key={idx}
                        onClick={() => handleOptionClick(idx)}
                        variant={variant}
                        disabled={isRemoved}
                        className={`h-full p-2 md:p-6 text-left flex items-center gap-2 md:gap-4 group transition-all border-2 ${
                          isRemoved ? 'opacity-0 pointer-events-none' : 'border-dracula-purple/10 hover:border-dracula-purple'
                        }`}
                      >
                        <div className={`liquid-option-circle w-7 h-7 md:w-14 md:h-14 rounded-lg md:rounded-2xl flex items-center justify-center border-2 shrink-0 transition-all ${
                          variant === 'correct' ? 'bg-dracula-green border-dracula-green text-dracula-bg' :
                          variant === 'wrong' ? 'bg-dracula-red border-dracula-red text-dracula-bg' :
                          variant === 'selected' ? 'bg-dracula-purple border-dracula-pink text-dracula-bg' :
                          'bg-dracula-current/40 border-dracula-purple/20 text-dracula-purple'
                        }`}>
                          <span className="text-sm md:text-2xl font-black">{String.fromCharCode(65 + idx)}</span>
                        </div>
                        <span className={`flex-1 text-[10px] md:text-lg lg:text-xl font-bold tracking-tight leading-tight ${
                          variant === 'selected' ? 'text-dracula-bg' : 'text-dracula-foreground'
                        }`}>{opt}</span>
                      </LiquidButton>
                    );
                  })}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right: Player & Status */}
          <div className="flex lg:w-72 flex-col gap-4 shrink-0 min-h-0 order-first lg:order-last">
            <div className="flex-1 flex flex-col items-center justify-center p-2 md:p-6 relative overflow-visible">
              <div className="relative mb-6 lg:mb-12 w-full flex justify-center">
                {/* Holographic Base/Floor Reflection */}
                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-32 h-8 bg-dracula-purple/10 blur-xl rounded-[100%] animate-pulse" />
                
                {/* Holographic Glow Background */}
                <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 blur-[60px] rounded-full animate-pulse transition-colors duration-500 ${
                  presenterReaction === 'correct' ? 'bg-dracula-green/40' :
                  presenterReaction === 'wrong' ? 'bg-dracula-red/40' :
                  'bg-dracula-purple/20'
                }`} />
                
                <motion.div 
                  key={presenterReaction}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="w-24 h-24 md:w-48 md:h-48 lg:w-56 lg:h-56 relative z-20"
                >
                  {presenterReaction === 'idle' ? (
                    <div className="relative w-full h-full">
                      <img 
                        src="https://img.icons8.com/3d-fluency/240/manager.png"
                        alt="Apresentador" 
                        className="w-full h-full object-contain drop-shadow-[0_0_45px_rgba(189,147,249,0.8)] opacity-95 brightness-110" 
                        referrerPolicy="no-referrer" 
                      />
                      {/* Holographic Scan Line Effect */}
                      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-full">
                        <motion.div 
                          animate={{ y: ['-100%', '200%'] }}
                          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                          className="w-full h-1 bg-dracula-cyan/30 blur-[2px] shadow-[0_0_10px_rgba(139,233,253,0.5)]"
                        />
                      </div>
                    </div>
                  ) : presenterReaction === 'correct' ? (
                    <motion.div 
                      initial={{ scale: 0, rotate: -15 }}
                      animate={{ scale: 1.4, rotate: 0 }}
                      className="w-full h-full flex items-center justify-center"
                    >
                      <img 
                        src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Thumbs%20up/Default/3D/thumbs_up_3d_default.png" 
                        alt="Acertou" 
                        className="w-full h-full object-contain drop-shadow-[0_0_30px_rgba(80,250,123,0.8)]"
                        referrerPolicy="no-referrer" 
                      />
                    </motion.div>
                  ) : (
                    <motion.div 
                      initial={{ scale: 0, rotate: 15 }}
                      animate={{ scale: 1.4, rotate: 0 }}
                      className="w-full h-full flex items-center justify-center"
                    >
                      <img 
                        src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Thumbs%20down/Default/3D/thumbs_down_3d_default.png" 
                        alt="Errou" 
                        className="w-full h-full object-contain drop-shadow-[0_0_30px_rgba(255,85,85,0.8)]"
                        referrerPolicy="no-referrer" 
                      />
                    </motion.div>
                  )}
                </motion.div>
                
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-6 py-1.5 bg-dracula-purple/20 backdrop-blur-md text-dracula-purple text-[10px] font-black rounded-full uppercase tracking-widest shadow-[0_0_15px_rgba(189,147,249,0.3)] border border-dracula-purple/40 z-30">
                  APRESENTADOR HOLOGRÁFICO
                </div>
              </div>

              <div className="w-full space-y-6 relative z-10">
                {/* Floating Speech Bubble */}
                <AnimatePresence mode="wait">
                  <motion.div 
                    key={presenterMsg}
                    initial={{ opacity: 0, scale: 0.8, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.8, y: -10 }}
                    className="p-2 md:p-5 rounded-2xl bg-dracula-purple/10 backdrop-blur-xl border border-dracula-purple/30 text-center relative shadow-[0_0_40px_rgba(189,147,249,0.2)]"
                  >
                    {/* Speech Bubble Tail */}
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-dracula-purple/20 border-t border-l border-dracula-purple/30 rotate-45 backdrop-blur-xl" />
                    
                    <p className="text-xs md:text-sm text-dracula-foreground font-bold italic leading-relaxed relative z-10 drop-shadow-sm">
                      "{presenterMsg}"
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="space-y-2 p-4 bg-dracula-current/20 rounded-2xl border border-dracula-purple/10">
                  <div className="flex justify-between items-center">
                    <span className="liquid-label mb-0 text-[10px]">TEMPO RESTANTE</span>
                    <span className="font-black text-xs text-dracula-foreground">{timeLeft}S</span>
                  </div>
                  <ProgressBar3D 
                    progress={(timeLeft / config.timePerQuestion) * 100} 
                    color={timeLeft < 10 ? 'var(--color-dracula-red)' : 'var(--color-dracula-purple)'}
                  />
                </div>
              </div>
            </div>
            
            <div className="flex justify-between items-center p-4 bg-dracula-current/20 rounded-2xl border border-dracula-purple/10 shadow-sm">
              <span className="liquid-label mb-0">PRÓXIMA PONTUAÇÃO</span>
              <span className="font-black text-dracula-foreground">{(PRIZES[currentIdx] || 0).toLocaleString()} PONTOS</span>
            </div>
          </div>
        </div>
      </div>

      {/* Lifeline Modals */}
      <LiquidModal 
        isOpen={activeModal === 'cards'} 
        onClose={() => modalData?.selected !== null && setActiveModal(null)} 
        title="Ajuda das Cartas"
      >
        <div className="text-center space-y-12 py-8">
          <div className="flex justify-center gap-4 md:gap-8 perspective-1000">
            {activeModal === 'cards' && Array.isArray(modalData?.cards) && modalData.cards.map((card: any) => (
              <div key={card.id} className="relative w-24 h-36 md:w-32 md:h-48 group">
                <motion.div
                  initial={false}
                  animate={{ rotateY: card.revealed ? 180 : 0 }}
                  transition={{ duration: 0.6, type: 'spring', stiffness: 260, damping: 20 }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="w-full h-full relative cursor-pointer"
                  onClick={() => revealCard(card.id)}
                >
                  <div className="absolute inset-0 w-full h-full rounded-xl border-4 border-dracula-foreground shadow-2xl backface-hidden flex items-center justify-center overflow-hidden bg-dracula-current">
                    <div className="w-full h-full opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-from)_0%,_transparent_70%)] from-dracula-purple" />
                    <div className="absolute inset-2 border border-dracula-foreground/10 rounded-lg flex items-center justify-center">
                      <Sparkles className="w-8 h-8 text-dracula-foreground/20" />
                    </div>
                  </div>

                  <div 
                    className="absolute inset-0 w-full h-full rounded-xl border-2 border-dracula-purple/30 bg-dracula-foreground shadow-2xl backface-hidden flex flex-col justify-between p-2 md:p-4"
                    style={{ transform: 'rotateY(180deg)' }}
                  >
                    <div className={`flex flex-col items-start ${card.suit.color}`}>
                      <span className="text-lg md:text-2xl font-black leading-none">{card.label}</span>
                      <card.suit.icon className="w-3 h-3 md:w-5 md:h-5" />
                    </div>
                    <div className={`flex items-center justify-center ${card.suit.color}`}>
                      <card.suit.icon className="w-10 h-10 md:w-16 md:h-16 opacity-10 absolute" />
                      <span className="text-3xl md:text-5xl font-black z-10">{card.label}</span>
                    </div>
                    <div className={`flex flex-col items-end rotate-180 ${card.suit.color}`}>
                      <span className="text-lg md:text-2xl font-black leading-none">{card.label}</span>
                      <card.suit.icon className="w-3 h-3 md:w-5 md:h-5" />
                    </div>
                  </div>
                </motion.div>
                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-4/5 h-2 bg-black/40 blur-md rounded-full -z-10" />
              </div>
            ))}
          </div>
          
          {activeModal === 'cards' && modalData && modalData.selected !== null && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-md mx-auto">
              <div className="p-6 rounded-2xl bg-dracula-current/40 border border-dracula-purple/20 shadow-inner">
                <p className="text-2xl text-dracula-foreground font-black mb-2">
                  {modalData?.cards?.find((c: any) => c.id === modalData.selected)?.name} de {
                    modalData?.cards?.find((c: any) => c.id === modalData.selected)?.suit.icon.name === 'Heart' ? 'Copas' :
                    modalData?.cards?.find((c: any) => c.id === modalData.selected)?.suit.icon.name === 'Diamond' ? 'Ouros' :
                    modalData?.cards?.find((c: any) => c.id === modalData.selected)?.suit.icon.name === 'Club' ? 'Paus' : 'Espadas'
                  }!
                </p>
                <p className="text-dracula-comment text-lg">
                  {modalData.removed === 0 
                    ? 'O Rei não removeu nada. Que azar!' 
                    : `Sua sorte eliminou ${modalData.removed} ${modalData.removed === 1 ? 'opção errada' : 'opções erradas'}!`}
                </p>
              </div>
              <LiquidButton onClick={() => setActiveModal(null)} className="w-full py-5 font-black text-xl text-dracula-purple">CONTINUAR JOGO</LiquidButton>
            </motion.div>
          )}
        </div>
      </LiquidModal>

      <LiquidModal 
        isOpen={activeModal === 'students'} 
        onClose={() => setActiveModal(null)} 
        title="Os Universitários"
      >
        <div className="space-y-8">
          <div className="grid grid-cols-3 gap-6">
            {activeModal === 'students' && Array.isArray(modalData) && modalData.map((ans: number, i: number) => (
              <div key={i} className="text-center space-y-4">
                <div className="w-20 h-20 rounded-full bg-dracula-green/10 border-2 border-dracula-green/30 flex items-center justify-center mx-auto shadow-inner">
                  <GraduationCap className="w-10 h-10 text-dracula-green" />
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-dracula-comment uppercase tracking-tighter">UNIVERSITÁRIO {i + 1}</p>
                  <div className="p-3 rounded-xl bg-dracula-current/40 border border-dracula-purple/20 font-black text-3xl text-dracula-purple shadow-sm">
                    {String.fromCharCode(65 + ans)}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="p-4 rounded-xl bg-dracula-current/20 border border-dracula-purple/10 text-center italic text-dracula-comment font-medium">
            "Analisamos as escrituras e acreditamos que estas são as alternativas corretas."
          </div>
          <LiquidButton onClick={() => setActiveModal(null)} className="w-full py-4 font-bold text-dracula-purple">AGRADECER E VOLTAR</LiquidButton>
        </div>
      </LiquidModal>

      <LiquidModal 
        isOpen={activeModal === 'audience'} 
        onClose={() => setActiveModal(null)} 
        title="Opinião do Auditório (Placas)"
      >
        <div className="space-y-6 text-center py-2">
          <div className="grid grid-cols-5 md:grid-cols-10 gap-2 justify-center">
            {activeModal === 'audience' && Array.isArray(modalData) && Array.from({ length: 20 }).map((_, i) => {
              const rand = Math.random() * 100;
              let choice = 0;
              let sum = 0;
              for (let j = 0; j < modalData.length; j++) {
                sum += modalData[j];
                if (rand <= sum) {
                  choice = j;
                  break;
                }
              }
              return (
                <div key={i} className="flex flex-col items-center gap-1 perspective-1000">
                  <div className="w-8 h-8 md:w-10 md:h-10 rounded-full overflow-hidden border border-dracula-purple/20 shadow-sm">
                    <img src={`https://picsum.photos/seed/audience-${i}/100/100`} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  <motion.div
                    initial={{ rotateY: 0 }}
                    animate={{ rotateY: 180 }}
                    transition={{ delay: 0.5 + i * 0.05, duration: 0.6 }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="w-6 h-8 md:w-8 md:h-10 relative"
                  >
                    <div className="absolute inset-0 bg-dracula-purple border border-dracula-pink rounded flex items-center justify-center backface-hidden">
                      <div className="w-1 h-3 bg-dracula-bg rounded-full" />
                    </div>
                    <div 
                      className="absolute inset-0 bg-dracula-foreground border-2 border-dracula-purple rounded flex items-center justify-center backface-hidden"
                      style={{ transform: 'rotateY(180deg)' }}
                    >
                      <span className="text-dracula-bg font-black text-[10px] md:text-xs">{choice + 1}</span>
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto">
            {activeModal === 'audience' && Array.isArray(modalData) && modalData.map((percent: number, i: number) => (
              <div key={i} className="space-y-1">
                <div className="p-1 rounded bg-dracula-current/40 border border-dracula-purple/20 font-black text-dracula-purple text-sm">
                  {percent}%
                </div>
                <div className="text-[8px] font-black text-dracula-comment uppercase">OPÇÃO {String.fromCharCode(65 + i)}</div>
              </div>
            ))}
          </div>
          <LiquidButton onClick={() => setActiveModal(null)} className="w-full py-3 font-black text-lg text-dracula-purple">ENTENDIDO</LiquidButton>
        </div>
      </LiquidModal>
    </div>
  );
};
