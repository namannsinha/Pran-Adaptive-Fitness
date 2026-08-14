
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  Zap, 
  Trophy, 
  AlertOctagon, 
  Wind, 
  TrendingUp, 
  Flame,
  Dna
} from 'lucide-react';

interface GameEngineProps {
  gameConfig: any;
  currentAction: string | null;
  onGameOver: (stats: any) => void;
}

interface Obstacle {
  id: number;
  type: 'JUMP' | 'SQUAT' | 'GATE';
  z: number; // 0 to 100 (100 is far horizon, 0 is player)
  lane: number; // -1, 0, 1
  cleared: boolean;
}

export const GameEngine: React.FC<GameEngineProps> = ({ gameConfig, currentAction, onGameOver }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const gameState = useRef({
    momentum: 100,
    distance: 0,
    obstacles: [] as Obstacle[],
    nextObstacleId: 0,
    lastFrameTime: performance.now(),
    speed: 0,
    isPushupGateActive: false,
    pushupCount: 0,
    score: 0,
    gameOver: false
  });

  const [uiState, setUiState] = useState({
    momentum: 100,
    score: 0,
    speed: 0,
    pushupsNeeded: 0
  });

  const spawnObstacle = useCallback(() => {
    const types: ('JUMP' | 'SQUAT' | 'GATE')[] = ['JUMP', 'SQUAT'];
    if (Math.random() > 0.85) types.push('GATE');
    const type = types[Math.floor(Math.random() * types.length)];
    const newObs: Obstacle = {
      id: gameState.current.nextObstacleId++,
      type,
      z: 100,
      lane: Math.floor(Math.random() * 3) - 1,
      cleared: false
    };
    gameState.current.obstacles.push(newObs);
  }, []);

  const update = useCallback((time: number) => {
    const dt = (time - gameState.current.lastFrameTime) / 1000;
    gameState.current.lastFrameTime = time;

    if (gameState.current.gameOver) return;

    const runMultiplier = gameConfig.speedMultiplier || 1.0;
    
    if (gameState.current.isPushupGateActive) {
      gameState.current.speed = 0;
      if (currentAction === 'pushup') {
        gameState.current.pushupCount++;
        if (gameState.current.pushupCount >= 3) {
          gameState.current.isPushupGateActive = false;
          gameState.current.pushupCount = 0;
          gameState.current.momentum = Math.min(100, gameState.current.momentum + 20);
        }
      }
    } else {
      // Snappier speed adjustment
      const isJogging = currentAction === 'step';
      gameState.current.momentum -= dt * (isJogging ? 1.0 : (2.5 * (gameConfig.difficulty === 'beast' ? 1.5 : 1.0)));
      
      const targetSpeed = isJogging ? (gameState.current.momentum / 100) * 15 * runMultiplier : 0;
      const lerpSpeed = isJogging ? 2 : 4; // Faster deceleration
      gameState.current.speed += (targetSpeed - gameState.current.speed) * dt * lerpSpeed;
      
      gameState.current.distance += gameState.current.speed * dt;
      gameState.current.score += Math.floor(gameState.current.speed * dt * 10);
    }

    const spawnRate = gameConfig.obstacleDensity || 0.5;
    if (Math.random() < 0.02 * spawnRate && !gameState.current.isPushupGateActive) {
      spawnObstacle();
    }

    gameState.current.obstacles.forEach(obs => {
      obs.z -= gameState.current.speed * dt * 5;
      if (obs.z <= 5 && obs.z > 0 && !obs.cleared) {
        let success = false;
        if (obs.type === 'JUMP' && currentAction === 'jump') success = true;
        if (obs.type === 'SQUAT' && currentAction === 'squat') success = true;
        if (obs.type === 'GATE') {
          gameState.current.isPushupGateActive = true;
          obs.cleared = true;
          return;
        }

        if (success) {
          obs.cleared = true;
          gameState.current.momentum = Math.min(100, gameState.current.momentum + 5);
          gameState.current.score += 500;
        } else if (obs.z < 2) {
          obs.cleared = true;
          gameState.current.momentum -= 25;
          gameState.current.speed *= 0.3;
        }
      }
    });

    gameState.current.obstacles = gameState.current.obstacles.filter(o => o.z > -5);

    if (gameState.current.momentum <= 0) {
      gameState.current.gameOver = true;
      onGameOver({
        score: gameState.current.score,
        distance: Math.floor(gameState.current.distance),
        difficulty: gameConfig.difficulty
      });
    }

    if (Math.random() > 0.8) {
      setUiState({
        momentum: Math.max(0, Math.floor(gameState.current.momentum)),
        score: gameState.current.score,
        speed: Math.floor(gameState.current.speed),
        pushupsNeeded: gameState.current.isPushupGateActive ? (3 - gameState.current.pushupCount) : 0
      });
    }

    draw();
    requestRef.current = requestAnimationFrame(update);
  }, [currentAction, gameConfig, spawnObstacle, onGameOver]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const horizon = h * 0.4;
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const x = (w / 10) * i;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(w / 2 + (x - w / 2) * 0.1, horizon);
      ctx.stroke();
    }
    const gridOffset = (gameState.current.distance * 50) % 100;
    for (let i = 0; i < 20; i++) {
      const z = (i * 10 - gridOffset);
      if (z < 0) continue;
      const y = horizon + (h - horizon) * (1 - 100 / (100 + z));
      ctx.strokeStyle = `rgba(30, 41, 59, ${1 - z / 150})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    gameState.current.obstacles.forEach(obs => {
      const scale = 100 / (100 + obs.z);
      const xBase = w / 2 + (obs.lane * 150 * scale);
      const yBase = horizon + (h - horizon) * (1 - scale);
      const obsW = 100 * scale;
      const obsH = obs.type === 'JUMP' ? 20 * scale : 120 * scale;
      const yPos = obs.type === 'JUMP' ? yBase - 10 * scale : yBase - obsH;
      ctx.shadowBlur = 15;
      ctx.shadowColor = obs.type === 'GATE' ? '#f43f5e' : '#a855f7';
      ctx.fillStyle = obs.type === 'GATE' ? 'rgba(244, 63, 94, 0.8)' : 'rgba(168, 85, 247, 0.6)';
      ctx.fillRect(xBase - obsW / 2, yPos, obsW, obsH);
      ctx.shadowBlur = 0;
      if (obs.z < 50) {
        ctx.fillStyle = 'white';
        ctx.font = `bold ${12 * scale}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText(obs.type, xBase, yPos - 5);
      }
    });
    const entropyIntensity = 1 - (gameState.current.momentum / 100);
    const grd = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, `rgba(244, 63, 94, ${entropyIntensity * 0.4})`);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    const playerY = h * 0.85;
    ctx.fillStyle = '#22d3ee';
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#22d3ee';
    const bob = Math.sin(gameState.current.distance * 2) * 5;
    ctx.beginPath();
    ctx.ellipse(w / 2, playerY + bob, 20, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }, []);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current);
  }, [update]);

  return (
    <div className="relative w-full aspect-video bg-black rounded-[3rem] overflow-hidden border-8 border-slate-900 shadow-2xl">
      <canvas ref={canvasRef} width={1280} height={720} className="w-full h-full" />
      <div className="absolute inset-0 pointer-events-none p-12 flex flex-col justify-between">
        <div className="flex justify-between items-start">
          <div className="space-y-4">
             <div className="bg-slate-950/80 backdrop-blur-md p-6 rounded-3xl border border-slate-800 flex items-center gap-6">
                <div className="w-16 h-16 bg-cyan-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-cyan-500/20">
                   <Zap size={32} />
                </div>
                <div>
                  <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Momentum</div>
                  <div className="text-4xl font-black text-white tabular-nums">{uiState.momentum}%</div>
                </div>
             </div>
          </div>
          <div className="text-right">
             <div className="bg-slate-950/80 backdrop-blur-md px-8 py-4 rounded-3xl border border-slate-800 inline-block">
                <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Score</div>
                <div className="text-5xl font-black text-white tabular-nums">{uiState.score.toLocaleString()}</div>
             </div>
          </div>
        </div>
        {uiState.pushupsNeeded > 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-rose-500/20 backdrop-blur-sm animate-pulse">
            <div className="bg-slate-950 p-12 rounded-[4rem] border-4 border-rose-500 text-center space-y-6 shadow-2xl">
               <Flame size={80} className="text-rose-500 mx-auto" />
               <h3 className="text-4xl font-black text-white uppercase">Barrier</h3>
               <p className="text-rose-200 text-xl font-bold">Push-ups: {uiState.pushupsNeeded}</p>
            </div>
          </div>
        )}
      </div>
      {gameState.current.gameOver && (
        <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-2xl flex flex-col items-center justify-center text-center p-12 animate-in fade-in zoom-in duration-700">
           <AlertOctagon size={100} className="text-rose-500 mb-8" />
           <h2 className="text-7xl font-black text-white tracking-tighter mb-4">LOST SYNC</h2>
           <button onClick={() => window.location.reload()} className="bg-white text-slate-950 px-16 py-6 rounded-[2rem] font-black text-2xl hover:bg-cyan-400 transition-all">RETRY</button>
        </div>
      )}
    </div>
  );
};
