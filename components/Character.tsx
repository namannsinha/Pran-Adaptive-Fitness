
import React from 'react';

export type CharacterAction = 'IDLE' | 'RUN' | 'JUMP' | 'SQUAT' | 'STEP_LEFT' | 'STEP_RIGHT' | 'PUSHUP' | 'JACK';

interface CharacterProps {
  action: CharacterAction;
}

export const Character: React.FC<CharacterProps> = ({ action }) => {
  // Stylized character using optimized CSS transitions
  // Shortened duration from 300ms to 100ms for high responsiveness
  return (
    <div className={`relative w-32 h-48 transition-all duration-100 ease-out transform-gpu
      ${action === 'JUMP' ? '-translate-y-24 scale-y-110' : ''}
      ${action === 'SQUAT' ? 'translate-y-12 scale-y-50' : ''}
      ${action === 'STEP_LEFT' ? '-translate-x-32 rotate-[-5deg]' : ''}
      ${action === 'STEP_RIGHT' ? 'translate-x-32 rotate-[5deg]' : ''}
      ${action === 'PUSHUP' ? 'rotate-90 translate-y-16' : ''}
      ${action === 'JACK' ? 'scale-125' : ''}
      ${action === 'RUN' ? 'animate-bounce' : ''}
    `}>
      {/* Head */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-12 bg-slate-800 rounded-full border-4 border-slate-700 shadow-lg z-20">
        <div className="absolute top-3 right-2 w-2 h-2 bg-white rounded-full animate-pulse" />
      </div>

      {/* Torso */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-10 h-24 bg-teal-500 rounded-3xl border-4 border-teal-600 shadow-inner z-10 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1/2 bg-teal-400 opacity-50" />
      </div>

      {/* Arms */}
      <div className={`absolute top-12 left-0 w-4 h-20 bg-slate-800 rounded-full origin-top transition-transform duration-100
        ${action === 'JACK' ? '-rotate-[140deg] -translate-y-2' : 'rotate-12'}
        ${action === 'RUN' ? 'animate-pulse' : ''}
        ${action === 'PUSHUP' ? '-rotate-45' : ''}
      `} />
      <div className={`absolute top-12 right-0 w-4 h-20 bg-slate-800 rounded-full origin-top transition-transform duration-100
        ${action === 'JACK' ? 'rotate-[140deg] -translate-y-2' : '-rotate-12'}
        ${action === 'RUN' ? 'animate-pulse' : ''}
        ${action === 'PUSHUP' ? 'rotate-45' : ''}
      `} />

      {/* Legs */}
      <div className={`absolute bottom-0 left-2 w-5 h-20 bg-slate-800 rounded-full origin-top transition-all duration-100
        ${action === 'JACK' ? '-rotate-45 -translate-x-4' : ''}
        ${action === 'RUN' ? 'skew-x-12' : ''}
        ${action === 'SQUAT' ? 'rotate-90 -translate-y-4' : ''}
      `} />
      <div className={`absolute bottom-0 right-2 w-5 h-20 bg-slate-800 rounded-full origin-top transition-all duration-100
        ${action === 'JACK' ? 'rotate-45 translate-x-4' : ''}
        ${action === 'RUN' ? '-skew-x-12' : ''}
        ${action === 'SQUAT' ? '-rotate-90 -translate-y-4' : ''}
      `} />

      {/* Shadow */}
      <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-24 h-4 bg-black/20 rounded-full blur-sm" />
    </div>
  );
};
