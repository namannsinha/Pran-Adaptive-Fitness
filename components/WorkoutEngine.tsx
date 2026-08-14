
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MovementMapper, PostureEvent } from './MovementMapper';
import { Character, CharacterAction } from './Character';
import { Heart, Trophy, AlertCircle, Play, Pause, Zap, Activity, Info, ChevronRight, ChevronLeft, Timer, Dumbbell, Sparkles, Flame, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface GameProps {
  gameConfig: any;
  calibrationData: any;
  onComplete: (stats: any) => void;
  onExit: (force?: boolean) => void;
}

type ObstacleType = 'LOW_BARRIER' | 'HIGH_BAR' | 'LEFT_WALL' | 'RIGHT_WALL' | 'PUSHUP_GATE' | 'JACK_BARRIER';

/**
 * ASSET CONFIGURATION
 * Single source of truth for exercise visuals.
 * User Videos are served directly from the public root (/).
 * Priority: userVideo (MP4) > defaultGif (Remote fallback) > Placeholder.
 */
const EXERCISE_ASSETS: Record<ObstacleType, { title: string; desc: string; userVideo?: string; defaultGif: string }> = {
  LOW_BARRIER: {
    title: 'SQUAT LOW',
    desc: 'Clear the high bar by squatting deep. Keep your chest up and weight on your heels.',
    userVideo: '/public/exercises/Squats.mp4', 
    defaultGif: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJidmZ0ZW96amRydm9zZzBxbWxhcHF5Znd4M2xrdWlnYnR4Y2R4ZSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o7TKv6eCiL6qWv9uM/giphy.gif'
  },
  HIGH_BAR: {
    title: 'JUMP UP',
    desc: 'Clear the floor barrier by jumping high. Use your arms for explosive power.',
    userVideo: '/public/exercises/Jump.mp4',
    defaultGif: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExdm96amRydm9zZzBxbWxhcHF5Znd4M2xrdWlnYnR4Y2R4ZSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/l3vR8IAtvP7Z7s9m8/giphy.gif'
  },
  LEFT_WALL: {
    title: 'STEP RIGHT',
    desc: 'Avoid the left wall by stepping clearly to your right side.',
    userVideo: undefined,
    defaultGif: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJidmZ0ZW96amRydm9zZzBxbWxhcHF5Znd4M2xrdWlnYnR4Y2R4ZSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o7TKv6eCiL6qWv9uM/giphy.gif'
  },
  RIGHT_WALL: {
    title: 'STEP LEFT',
    desc: 'Avoid the right wall by stepping clearly to your left side.',
    userVideo: undefined,
    defaultGif: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJidmZ0ZW96amRydm9zZzBxbWxhcHF5Znd4M2xrdWlnYnR4Y2R4ZSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o7TKv6eCiL6qWv9uM/giphy.gif'
  },
  PUSHUP_GATE: {
    title: 'PUSH UP',
    desc: 'Pass through the tunnel by performing a full push-up. Maintain a straight back.',
    userVideo: '/public/exercises/PushUps.mp4',
    defaultGif: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJidmZ0ZW96amRydm9zZzBxbWxhcHF5Znd4M2xrdWlnYnR4Y2R4ZSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o7TKMGpxU8SND8rsc/giphy.gif'
  },
  JACK_BARRIER: {
    title: 'JUMPING JACK',
    desc: 'Expand through the cross-gate with a full-extension jumping jack.',
    userVideo: '/public/exercises/JumpingJacks.mp4',
    defaultGif: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHJidmZ0ZW96amRydm9zZzBxbWxhcHF5Znd4M2xrdWlnYnR4Y2R4ZSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o7TKMGpxU8SND8rsc/giphy.gif'
  }
};

const INSTRUCTION_ORDER: ObstacleType[] = ['LOW_BARRIER', 'HIGH_BAR', 'LEFT_WALL', 'RIGHT_WALL', 'PUSHUP_GATE', 'JACK_BARRIER'];

// MET (Metabolic Equivalent of Task) Values
const MET_TABLE: Record<CharacterAction, number> = {
  IDLE: 1.2,        // Standing
  RUN: 8.0,         // Running in place / High knees
  JUMP: 10.0,       // Plyometrics
  SQUAT: 5.0,       // Bodyweight squats
  STEP_LEFT: 4.0,   // Side stepping (moderate)
  STEP_RIGHT: 4.0,  // Side stepping (moderate)
  PUSHUP: 8.0,      // Calisthenics
  JACK: 8.0         // Jumping Jacks
};

interface Obstacle {
  id: number;
  type: ObstacleType;
  distance: number; 
  cleared: boolean;
  weight: number;
}

export type PostureReport = {
  SQUAT: { good: number; poor: number };
  JUMP: { good: number; poor: number };
  PUSHUP: { good: number; poor: number };
  JACK: { good: number; poor: number };
  RUN: { good: number; poor: number };
};

export const WorkoutEngine: React.FC<GameProps> = ({ gameConfig, calibrationData, onComplete, onExit }) => {
  const [health, setHealth] = useState(500);
  const [xp, setXp] = useState(0);
  const [calories, setCalories] = useState(0);
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [activeObstacleType, setActiveObstacleType] = useState<ObstacleType | null>(null);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [currentAction, setCurrentAction] = useState<CharacterAction>('IDLE');
  const [isPaused, setIsPaused] = useState(false);
  const [cheatingDetected, setCheatingDetected] = useState(false);
  const [showCarousel, setShowCarousel] = useState(true);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [mediaStatus, setMediaStatus] = useState<'video' | 'gif' | 'placeholder'>('video');
  const [speedTrend, setSpeedTrend] = useState<'STABLE' | 'UP' | 'DOWN'>('STABLE');

  const obstaclesRef = useRef<Obstacle[]>([]);
  const caloriesRef = useRef(0);
  const currentActionRef = useRef<CharacterAction>('IDLE'); // Ref for loop access

  const postureReportRef = useRef<PostureReport>({
    SQUAT: { good: 0, poor: 0 },
    JUMP: { good: 0, poor: 0 },
    PUSHUP: { good: 0, poor: 0 },
    JACK: { good: 0, poor: 0 },
    RUN: { good: 0, poor: 0 }
  });

  const dynamicOffsetRef = useRef(0);
  const consecutiveClearsRef = useRef(0);
  const activeSpeedRef = useRef(0);
  const trendTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isHighRisk = (gameConfig.healthModifiers && gameConfig.healthModifiers.length > 0) || gameConfig.activityLevel === 'sedentary';
  const baseSpeed = gameConfig.activityLevel === 'active' ? 4.7 : (isHighRisk ? 3.95 : 4.35);
  const userWeight = gameConfig.weight || 70; // Default to 70kg if missing
  
  const MAX_OFFSET = 0.8; // Increased range for better dynamic feel
  const MIN_OFFSET = -0.8;
  const SUCCESS_WINDOW = 3;
  const SUCCESS_INC = 0.05; // More responsive increase
  const FAIL_DEC = isHighRisk ? 0.08 : 0.05;

  const isPausedRef = useRef(isPaused);
  const cheatingDetectedRef = useRef(cheatingDetected);
  const isGameOverRef = useRef(isGameOver);
  const isSuccessRef = useRef(isSuccess);
  const activeObstacleRef = useRef<Obstacle | null>(null);

  useEffect(() => {
    isPausedRef.current = isPaused || showCarousel;
    cheatingDetectedRef.current = cheatingDetected;
    isGameOverRef.current = isGameOver;
    isSuccessRef.current = isSuccess;
  }, [isPaused, cheatingDetected, isGameOver, isSuccess, showCarousel]);

  // Reset media status when switching instructions
  useEffect(() => {
    const asset = EXERCISE_ASSETS[INSTRUCTION_ORDER[carouselIndex]];
    if (asset.userVideo) {
      setMediaStatus('video');
    } else {
      setMediaStatus('gif');
    }
  }, [carouselIndex]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<number>(0);
  const lastTimestampRef = useRef(performance.now());
  const lastSpawnTimeRef = useRef(performance.now());
  const lastTypeRef = useRef<ObstacleType | null>(null);
  
  const xpTarget = gameConfig.xpTarget || (gameConfig.mode === 'senior' ? 700 : 1000);

  const handleExit = useCallback((force: boolean = false) => {
    // Pass force flag to parent to decide whether to show confirmation
    onExit(force);
  }, [onExit]);

  // Helper to trigger UI speed trend
  const triggerSpeedFeedback = useCallback((trend: 'UP' | 'DOWN') => {
    setSpeedTrend(trend);
    if (trendTimeoutRef.current) clearTimeout(trendTimeoutRef.current);
    trendTimeoutRef.current = setTimeout(() => {
        setSpeedTrend('STABLE');
    }, 1500);
  }, []);

  const spawnObstacle = useCallback(() => {
    if (showCarousel || isGameOverRef.current) return;

    const types: ObstacleType[] = ['LOW_BARRIER', 'HIGH_BAR', 'LEFT_WALL', 'RIGHT_WALL', 'PUSHUP_GATE', 'JACK_BARRIER'];
    const weights = gameConfig.obstacleWeights || {
      LOW_BARRIER: 1, HIGH_BAR: 1, LEFT_WALL: 1, RIGHT_WALL: 1, PUSHUP_GATE: 1, JACK_BARRIER: 1
    };

    const availableTypes = types.filter(t => t !== lastTypeRef.current);
    const totalWeight = availableTypes.reduce((sum, type) => sum + (weights[type] || 0), 0);
    let random = Math.random() * totalWeight;
    let selectedType: ObstacleType = availableTypes[0];

    for (const t of availableTypes) {
      const weight = weights[t] || 0;
      if (random < weight) {
        selectedType = t;
        break;
      }
      random -= weight;
    }

    const newObs: Obstacle = { 
      id: Date.now(), 
      type: selectedType, 
      distance: 100, 
      cleared: false, 
      weight: (selectedType === 'LEFT_WALL' || selectedType === 'RIGHT_WALL') ? 50 : 60 
    };
    
    lastTypeRef.current = selectedType;
    
    // Update both Ref (logic) and State (render)
    obstaclesRef.current = [newObs];
    setObstacles([newObs]);
    lastSpawnTimeRef.current = performance.now();
  }, [gameConfig.obstacleWeights, showCarousel]);

  const handleStartRun = () => {
    setShowCarousel(false);
    setIsPaused(false);
    // Reset timestamp to prevent massive dt jump
    lastTimestampRef.current = performance.now();
  };

  const handleAction = useCallback((action: CharacterAction) => {
    if (isPausedRef.current || cheatingDetectedRef.current || isGameOverRef.current || isSuccessRef.current) return;
    
    setCurrentAction(action);
    currentActionRef.current = action;

    const target = activeObstacleRef.current;
    if (target && !target.cleared && action !== 'IDLE') {
      const matches = (
        (target.type === 'LOW_BARRIER' && action === 'SQUAT') ||
        (target.type === 'HIGH_BAR' && action === 'JUMP') ||
        (target.type === 'LEFT_WALL' && action === 'STEP_RIGHT') ||
        (target.type === 'RIGHT_WALL' && action === 'STEP_LEFT') ||
        (target.type === 'PUSHUP_GATE' && action === 'PUSHUP') ||
        (target.type === 'JACK_BARRIER' && action === 'JACK')
      );

      if (matches) {
        setXp(x => x + target.weight);
        
        // Clear obstacles from Ref and State immediately
        obstaclesRef.current = [];
        setObstacles([]);
        
        activeObstacleRef.current = null;
        setActiveObstacleType(null);

        // Reflex Bonus: If cleared while still "far away" (> 50 distance), count double
        // This rewards faster reaction times with faster progression
        const reflexBonus = target.distance > 50 ? 2 : 1;
        consecutiveClearsRef.current += reflexBonus;

        if (consecutiveClearsRef.current >= SUCCESS_WINDOW) {
          const prevOffset = dynamicOffsetRef.current;
          dynamicOffsetRef.current = Math.min(dynamicOffsetRef.current + SUCCESS_INC, MAX_OFFSET);
          
          if (dynamicOffsetRef.current > prevOffset) {
             triggerSpeedFeedback('UP');
          }
          consecutiveClearsRef.current = 0;
        }
      }
    }
  }, [MAX_OFFSET, triggerSpeedFeedback]);

  const handlePostureEvent = useCallback((event: PostureEvent) => {
    const { exercise, quality } = event;
    if (quality === 'GOOD') postureReportRef.current[exercise].good++;
    else postureReportRef.current[exercise].poor++;
  }, []);

  // Main Game Loop
  useEffect(() => {
    activeSpeedRef.current = baseSpeed + dynamicOffsetRef.current;

    const run = (time: number) => {
      const dt = (time - lastTimestampRef.current) / 1000;
      lastTimestampRef.current = time;

      // Ensure loop continues but logic halts on pause/state flags
      if (isPaused || showCarousel || cheatingDetected || isGameOver || isSuccess) {
        gameLoopRef.current = requestAnimationFrame(run);
        return;
      }

      // --- Calorie Calculation ---
      // Formula: Kcal = (MET * 3.5 * weight_kg) / 200 * duration_minutes
      // Simplification: Kcal/min = 0.0175 * MET * weight_kg
      const met = MET_TABLE[currentActionRef.current] || MET_TABLE.IDLE;
      const caloriesPerMinute = 0.0175 * met * userWeight;
      const caloriesPerFrame = caloriesPerMinute * (dt / 60);
      caloriesRef.current += caloriesPerFrame;
      setCalories(Math.floor(caloriesRef.current));
      // ---------------------------

      const currentObstacles = obstaclesRef.current;

      if (currentObstacles.length === 0 || currentObstacles.every(o => o.cleared)) {
        activeSpeedRef.current = baseSpeed + dynamicOffsetRef.current;
      }
      
      const speedPerFrame = activeSpeedRef.current * dt * 10; 
      
      // LOGIC UPDATE PHASE using Ref
      const nextObstacles = currentObstacles.map(o => ({ ...o, distance: o.distance - speedPerFrame })).filter(o => o.distance > -15);
      
      const primary = nextObstacles.find(o => o.distance > 0 && !o.cleared);
      activeObstacleRef.current = primary || null;
      setActiveObstacleType(primary ? primary.type : null);

      const missed = nextObstacles.find(o => o.distance <= 0 && !o.cleared);
      if (missed) {
        setHealth(h => Math.max(0, h - 60));
        missed.cleared = true;
        
        const prevOffset = dynamicOffsetRef.current;
        dynamicOffsetRef.current = Math.max(dynamicOffsetRef.current - FAIL_DEC, MIN_OFFSET);
        
        if (dynamicOffsetRef.current < prevOffset) {
           triggerSpeedFeedback('DOWN');
        }
        consecutiveClearsRef.current = 0;
      }

      if (nextObstacles.length === 0 || nextObstacles.every(o => o.cleared)) {
        if (time - lastSpawnTimeRef.current > 100) {
           spawnObstacle();
           // CRITICAL FIX: Schedule next frame and RETURN. 
           // Do NOT overwrite obstaclesRef with the empty 'nextObstacles' array below.
           // spawnObstacle() has already set the new obstacle state.
           gameLoopRef.current = requestAnimationFrame(run);
           return;
        }
      }

      // SYNC UPDATE PHASE to State and Ref
      obstaclesRef.current = nextObstacles;
      setObstacles(nextObstacles);

      gameLoopRef.current = requestAnimationFrame(run);
    };

    lastTimestampRef.current = performance.now();
    gameLoopRef.current = requestAnimationFrame(run);
    
    return () => cancelAnimationFrame(gameLoopRef.current);
    // REMOVED 'obstacles' from dependency array to prevent infinite loop reset
  }, [spawnObstacle, isPaused, showCarousel, cheatingDetected, isGameOver, isSuccess, baseSpeed, MIN_OFFSET, FAIL_DEC, userWeight, triggerSpeedFeedback]);

  useEffect(() => {
    if (health <= 0 && !isGameOver) {
      setIsGameOver(true);
      setTimeout(() => onComplete({ totalScore: xp, success: false, postureReport: postureReportRef.current, calories: Math.floor(caloriesRef.current) }), 2000);
    }
    if (xp >= xpTarget && !isSuccess) {
      setIsSuccess(true);
      setTimeout(() => onComplete({ totalScore: xp, success: true, postureReport: postureReportRef.current, calories: Math.floor(caloriesRef.current) }), 2000);
    }
  }, [health, xp, xpTarget, onComplete, isGameOver, isSuccess]);

  const renderObstacleShape = (obs: Obstacle) => {
    const styles: React.CSSProperties = {
      transform: `translateZ(0) scale(${2.0 - (obs.distance / 100) * 0.9})`,
      opacity: obs.distance > 0 ? (1 - (obs.distance - 20) / 80) : 0,
      display: obs.distance > 100 || obs.distance < -10 || obs.cleared ? 'none' : 'flex'
    };

    switch (obs.type) {
      case 'LOW_BARRIER':
        return (
          <div key={obs.id} className="absolute transition-all duration-75 border-8 rounded-full border-cyan-400 bg-cyan-600/90 shadow-[0_0_50px_rgba(34,211,238,0.5)]"
            style={{ ...styles, top: '20%', left: '0', width: '100%', height: '80px' }}
          />
        );
      case 'HIGH_BAR':
        return (
          <div key={obs.id} className="absolute transition-all duration-75 border-8 rounded-full border-amber-400 bg-amber-600/90 shadow-[0_0_50px_rgba(251,191,36,0.5)]"
            style={{ ...styles, bottom: '5%', left: '0', width: '100%', height: '100px' }}
          />
        );
      case 'LEFT_WALL':
        return (
          <div key={obs.id} className="absolute transition-all duration-75 border-8 rounded-3xl border-rose-400 bg-rose-600/90 shadow-[0_0_50px_rgba(244,63,94,0.5)]"
            style={{ ...styles, top: '0', left: '0', width: '40%', height: '100%' }}
          />
        );
      case 'RIGHT_WALL':
        return (
          <div key={obs.id} className="absolute transition-all duration-75 border-8 rounded-3xl border-rose-400 bg-rose-600/90 shadow-[0_0_50px_rgba(244,63,94,0.5)]"
            style={{ ...styles, top: '0', right: '0', width: '40%', height: '100%' }}
          />
        );
      case 'PUSHUP_GATE':
        return (
          <div key={obs.id} className="absolute transition-all duration-75 border-[12px] border-b-0 rounded-t-[5rem] border-indigo-400 bg-indigo-900/40 shadow-[0_0_80px_rgba(129,140,248,0.3)]"
            style={{ ...styles, bottom: '0', left: '10%', width: '80%', height: '250px' }}
          />
        );
      case 'JACK_BARRIER':
        return (
          <div key={obs.id} className="absolute transition-all duration-75 flex items-center justify-center"
            style={{ ...styles, top: '0', left: '0', width: '100%', height: '100%' }}
          >
            <div className="absolute w-[80%] h-[30px] bg-emerald-500 border-4 border-emerald-300 rounded-full rotate-45 shadow-[0_0_40px_rgba(16,185,129,0.5)]" />
            <div className="absolute w-[80%] h-[30px] bg-emerald-500 border-4 border-emerald-300 rounded-full -rotate-45 shadow-[0_0_40px_rgba(16,185,129,0.5)]" />
          </div>
        );
      default:
        return null;
    }
  };

  const currentAsset = EXERCISE_ASSETS[INSTRUCTION_ORDER[carouselIndex]];

  /**
   * PURE CONDITIONAL RENDERING LOGIC
   * Follows Asset Priority: Local MP4 -> Default GIF -> Placeholder.
   * Ensures only one media element is rendered at a time.
   */
  const renderCarouselMedia = () => {
    if (mediaStatus === 'video' && currentAsset.userVideo) {
      return (
        <video 
          key={currentAsset.userVideo}
          src={currentAsset.userVideo}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover rounded-xl"
          onError={() => setMediaStatus('gif')}
        />
      );
    }
    
    if (mediaStatus === 'gif' || (mediaStatus === 'video' && !currentAsset.userVideo)) {
      return (
        <img 
          key={currentAsset.defaultGif}
          src={currentAsset.defaultGif} 
          alt={`${currentAsset.title} demo`} 
          className="w-full h-full object-cover opacity-90"
          onError={() => setMediaStatus('placeholder')}
        />
      );
    }

    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-500">
        <Dumbbell size={64} className="mb-4 opacity-20" />
        <span className="text-sm font-black uppercase tracking-widest opacity-40">Demo Unavailable</span>
      </div>
    );
  };

  return (
    <div className="relative h-[85vh] flex flex-col xl:flex-row gap-6 p-4 bg-yellow-50/50 rounded-[4rem]">
      {/* Pre-Game Carousel Modal */}
      {showCarousel && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-2xl flex flex-col items-center justify-center z-[100] p-4 md:p-12 animate-in fade-in duration-500">
          <div className="max-w-4xl w-full flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-500/10 text-teal-400 text-[10px] font-black tracking-widest uppercase border border-teal-500/20 mb-8">
              <Sparkles size={14} /> Training Phase: {carouselIndex + 1} / {INSTRUCTION_ORDER.length}
            </div>
            
            <div className="w-full relative flex items-center justify-center min-h-[500px]">
              <button 
                onClick={() => setCarouselIndex(prev => Math.max(0, prev - 1))}
                className={`absolute left-0 z-10 p-4 rounded-full bg-white/5 border border-white/10 text-white transition-all hover:bg-white/10 ${carouselIndex === 0 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
              >
                <ChevronLeft size={32} />
              </button>

              <div className="w-full overflow-hidden flex justify-center">
                <div className="w-full max-w-2xl bg-white/5 border border-white/10 rounded-[3rem] p-8 md:p-12 text-center shadow-2xl animate-in slide-in-from-right-12 duration-300" key={carouselIndex}>
                  <h3 className="text-4xl md:text-5xl font-black text-white mb-4 italic tracking-tighter uppercase">
                    {currentAsset.title}
                  </h3>
                  <p className="text-slate-400 text-lg font-medium mb-10 max-w-lg mx-auto leading-relaxed">
                    {currentAsset.desc}
                  </p>
                  <div className="relative rounded-[2.5rem] overflow-hidden border-4 border-white/10 shadow-2xl aspect-video bg-black group mx-auto max-w-md flex items-center justify-center">
                    {renderCarouselMedia()}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setCarouselIndex(prev => Math.min(INSTRUCTION_ORDER.length - 1, prev + 1))}
                className={`absolute right-0 z-10 p-4 rounded-full bg-white/5 border border-white/10 text-white transition-all hover:bg-white/10 ${carouselIndex === INSTRUCTION_ORDER.length - 1 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
              >
                <ChevronRight size={32} />
              </button>
            </div>

            <div className="mt-12 flex flex-col items-center gap-6">
              <div className="flex gap-2">
                {INSTRUCTION_ORDER.map((_, i) => (
                  <div key={i} className={`h-2 rounded-full transition-all duration-300 ${i === carouselIndex ? 'w-8 bg-teal-500' : 'w-2 bg-white/20'}`} />
                ))}
              </div>

              {carouselIndex === INSTRUCTION_ORDER.length - 1 ? (
                <button 
                  onClick={handleStartRun}
                  className="bg-teal-500 text-white px-16 py-8 rounded-[2.5rem] font-black text-2xl hover:bg-teal-400 transition-all shadow-xl hover:-translate-y-1 active:translate-y-0 border-b-8 border-teal-800"
                >
                  BEGIN RUN <Play className="inline ml-2 fill-current" size={24} />
                </button>
              ) : (
                <button 
                  onClick={() => setCarouselIndex(prev => Math.min(INSTRUCTION_ORDER.length - 1, prev + 1))}
                  className="bg-slate-800 text-white px-12 py-5 rounded-3xl font-black text-xl hover:bg-slate-700 transition-all"
                >
                  NEXT EXERCISE
                </button>
              )}
              
              <button 
                onClick={handleStartRun} 
                className="text-slate-500 font-bold hover:text-slate-300 transition-colors uppercase tracking-widest text-xs"
              >
                Skip Tutorial
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 relative bg-slate-900 rounded-[3rem] border-8 border-white shadow-2xl overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-900/20 to-slate-900" />
        <div className="absolute bottom-0 w-full h-1/2 overflow-hidden opacity-20">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.1)_1px,transparent_1px)] bg-[length:40px_40px] [transform:perspective(500px)_rotateX(60deg)_translateY(-50%)]" />
        </div>

        <div className="absolute inset-0 pointer-events-none p-8 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div className="space-y-4">
              <div className="bg-white/10 backdrop-blur-xl px-6 py-4 rounded-3xl border border-white/20 flex items-center gap-4 shadow-2xl">
                <Heart className="text-rose-500 fill-rose-500 animate-pulse" size={32} />
                <div><div className="text-[10px] font-black text-rose-300 uppercase tracking-widest">HP</div><div className="text-3xl font-black text-white tabular-nums">{health}</div></div>
              </div>
              <div className="bg-white/10 backdrop-blur-xl px-6 py-4 rounded-3xl border border-white/20 flex items-center gap-4 shadow-2xl">
                <Trophy className="text-teal-400" size={32} />
                <div><div className="text-[10px] font-black text-teal-300 uppercase tracking-widest">XP / {xpTarget}</div><div className="text-3xl font-black text-white tabular-nums">{xp}</div></div>
              </div>
              <div className="bg-white/10 backdrop-blur-xl px-6 py-4 rounded-3xl border border-white/20 flex items-center gap-4 shadow-2xl">
                <Flame className="text-orange-500 fill-orange-500 animate-pulse" size={32} />
                <div><div className="text-[10px] font-black text-orange-300 uppercase tracking-widest">KCAL</div><div className="text-3xl font-black text-white tabular-nums">{calories}</div></div>
              </div>
            </div>
            {!showCarousel && (
              <button onClick={() => setIsPaused(!isPaused)} className="bg-white/10 backdrop-blur-xl p-5 rounded-full border border-white/20 pointer-events-auto hover:scale-110 active:scale-95 transition-all text-white">
                {isPaused ? <Play size={24} fill="currentColor" /> : <Pause size={24} fill="currentColor" />}
              </button>
            )}
          </div>

          <div className="absolute inset-0 flex items-center justify-center">
            <Character action={currentAction} />
            {obstacles.map(obs => renderObstacleShape(obs))}
          </div>
          
          <div className="flex justify-center mb-8 h-12">
            {cheatingDetected && <div className="bg-amber-500 text-white px-8 py-2 rounded-full font-black animate-pulse">CHEATING DETECTED</div>}
          </div>
        </div>

        {isPaused && !showCarousel && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl flex flex-col items-center justify-center text-white z-50 pointer-events-auto">
            <h2 className="text-6xl font-black mb-8 italic tracking-tighter text-center">PAUSED</h2>
            <div className="flex gap-4">
              <button onClick={() => setIsPaused(false)} className="bg-teal-500 px-12 py-6 rounded-3xl font-black text-2xl shadow-xl border-b-8 border-teal-800 hover:bg-teal-400 transition-all hover:-translate-y-1">RESUME</button>
              <button onClick={() => handleExit(true)} className="bg-slate-700 px-12 py-6 rounded-3xl font-black text-2xl hover:bg-slate-600 transition-all hover:-translate-y-1">QUIT</button>
            </div>
          </div>
        )}
      </div>

      {/* Side Panel UI during Gameplay - STRICT TEXT ONLY */}
      <div className="w-full xl:w-96 flex flex-col gap-6">
        <div className={`bg-white rounded-[3rem] border-4 p-8 shadow-xl transition-all duration-300 ${activeObstacleType ? 'border-indigo-500 ring-4 ring-indigo-50' : 'border-slate-100 opacity-60'}`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${activeObstacleType ? 'bg-indigo-500 animate-pulse' : 'bg-slate-300'}`} />
              <h3 className="font-black text-slate-400 uppercase tracking-widest text-[10px]">Objective</h3>
            </div>
            {activeObstacleType && (
              <div className="bg-indigo-100 text-indigo-600 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-tighter animate-bounce">
                Incoming
              </div>
            )}
          </div>

          {activeObstacleType ? (
            <div className="animate-in slide-in-from-top-2 duration-300">
              <div className="text-3xl font-black text-slate-800 leading-tight mb-2 uppercase italic">
                {EXERCISE_ASSETS[activeObstacleType].title}
              </div>
              <p className="text-slate-500 text-sm font-medium leading-snug">
                {EXERCISE_ASSETS[activeObstacleType].desc.split('.')[0]}.
              </p>
            </div>
          ) : (
            <div className="h-24 flex flex-col items-center justify-center text-center">
              <Activity className="text-slate-200 mb-2" size={32} />
              <div className="text-slate-300 font-bold uppercase tracking-widest text-[10px]">Lane Clear</div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-[3rem] p-6 border-4 border-yellow-100 shadow-xl overflow-hidden relative flex-1">
          <div className="flex items-center gap-3 mb-4">
            <Activity className="text-teal-600" size={24} />
            <h3 className="font-black text-slate-800 uppercase tracking-widest text-sm">Action Feedback</h3>
          </div>
          {/* UPDATED: Container no longer forces aspect ratio, allows video to scale naturally with object-contain */}
          <div className="bg-slate-900 rounded-3xl border-4 border-slate-200 overflow-hidden relative mx-auto w-full max-w-[280px] h-[320px] flex items-center justify-center">
            <video ref={videoRef} className="absolute opacity-0 pointer-events-none -z-10" playsInline muted autoPlay />
            <canvas ref={canvasRef} className="w-full h-full object-contain opacity-90" />
            <div className="absolute top-4 right-4 bg-teal-500 text-white text-[10px] font-black px-3 py-1 rounded-full shadow-lg flex items-center gap-1">
               <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" /> LIVE
            </div>
          </div>
          
          <div className="mt-6 grid grid-cols-1 gap-3">
             <div className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Last Pose</span>
                  <span className="text-lg font-black text-slate-800">{currentAction}</span>
                </div>
                <div className="p-2 bg-white rounded-xl shadow-sm"><Zap className="text-yellow-400" size={16} /></div>
             </div>
             <div className={`flex justify-between items-center p-4 rounded-2xl border transition-colors duration-500 ${speedTrend !== 'STABLE' ? (speedTrend === 'UP' ? 'bg-teal-50 border-teal-200' : 'bg-rose-50 border-rose-200') : 'bg-slate-50 border-slate-100'}`}>
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Velocity</span>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black text-teal-600">{(activeSpeedRef.current).toFixed(1)} m/s</span>
                    {speedTrend === 'UP' && <TrendingUp size={16} className="text-teal-500 animate-bounce" />}
                    {speedTrend === 'DOWN' && <TrendingDown size={16} className="text-rose-500 animate-bounce" />}
                    {speedTrend === 'STABLE' && dynamicOffsetRef.current !== 0 && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${dynamicOffsetRef.current > 0 ? 'bg-teal-100 text-teal-600' : 'bg-rose-100 text-rose-600'}`}>
                            {dynamicOffsetRef.current > 0 ? '+' : ''}{dynamicOffsetRef.current.toFixed(1)}
                        </span>
                    )}
                  </div>
                </div>
                <div className="p-2 bg-white rounded-xl shadow-sm"><Timer className="text-teal-500" size={16} /></div>
             </div>
          </div>
        </div>

        <div className="bg-teal-900 rounded-[3rem] p-6 text-white shadow-xl relative overflow-hidden group">
          <Info className="absolute -top-4 -right-4 opacity-10 w-24 h-24 group-hover:rotate-12 transition-transform" />
          <h4 className="font-black text-teal-200 uppercase tracking-[0.2em] text-[10px] mb-2 flex items-center gap-2">
            <Zap size={14} className="text-yellow-400" /> Pro Tip
          </h4>
          <p className="text-xs font-medium opacity-80 leading-relaxed">
            Match the shape's position. Barriers are high, bars are low. Don't look at the text, look at the geometry.
          </p>
        </div>
      </div>

      <MovementMapper 
        calibrationData={calibrationData} 
        activeObstacle={activeObstacleType} 
        onActionDetected={handleAction} 
        onPostureEvent={handlePostureEvent} 
        onKillSwitch={() => handleExit(false)} 
        onCheating={setCheatingDetected} 
        isPaused={isPaused || showCarousel} 
        videoRef={videoRef} 
        canvasRef={canvasRef} 
      />
    </div>
  );
};
