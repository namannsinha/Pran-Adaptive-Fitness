
import React, { useMemo } from 'react';
import { 
  Play, 
  Flame, 
  Target, 
  History, 
  Zap,
  Quote,
  TrendingUp,
  Award,
  ChevronRight
} from 'lucide-react';
import { UserProfile } from '../utils/authStorage';
import { getDailyQuote } from '../utils/quoteEngine';

interface HomePageProps {
  user: UserProfile;
  onStartWorkout: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ user, onStartWorkout }) => {
  const quote = useMemo(() => getDailyQuote(), []);

  const history = user.workoutHistory || [];
  // Chronological order for chart (Oldest -> Newest)
  const chartData = useMemo(() => history.slice(-5), [history]);
  
  // Calculate max score for Y-axis scaling (min 500 to prevent flatline)
  const maxScore = useMemo(() => {
    if (chartData.length === 0) return 500;
    const max = Math.max(...chartData.map(s => s.xp));
    return Math.max(max * 1.2, 500); 
  }, [chartData]);

  // Determine dynamic subtext based on user progress
  const activitySubtext = useMemo(() => {
    const count = history.length;
    if (count === 0) return "Ready to Begin";
    if (count < 3) return "Building Consistency";
    return "Trailing 5 Runs";
  }, [history]);

  // Generate SVG Points
  const points = useMemo(() => {
    return chartData.map((session, i) => {
      const x = chartData.length === 1 ? 50 : (i / (chartData.length - 1)) * 100;
      // Invert Y because SVG 0 is top
      const y = 100 - ((session.xp / maxScore) * 100);
      return { x, y, session };
    });
  }, [chartData, maxScore]);

  // Generate Path D strings
  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    if (points.length === 1) return `M 0,${points[0].y} L 100,${points[0].y}`;
    return `M ${points.map(p => `${p.x},${p.y}`).join(' L ')}`;
  }, [points]);

  const areaPath = useMemo(() => {
    if (points.length === 0) return '';
    if (points.length === 1) return `M 0,${points[0].y} L 100,${points[0].y} L 100,100 L 0,100 Z`;
    return `${linePath} L 100,100 L 0,100 Z`;
  }, [linePath, points]);

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-700">
      {/* Welcome & Quote Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white p-10 rounded-[3rem] border-4 border-white ring-4 ring-yellow-50 shadow-xl flex flex-col justify-center">
          <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-4">
            Hello, <span className="text-teal-600">{user.name.split(' ')[0]}!</span>
          </h2>
          <div className="relative">
            <Quote className="absolute -top-4 -left-4 text-teal-100 w-12 h-12 -z-10" />
            <p className="text-xl font-bold text-slate-600 italic leading-relaxed">
              "{quote}"
            </p>
          </div>
        </div>

        <div className="bg-slate-900 p-10 rounded-[3rem] shadow-xl text-white flex flex-col items-center justify-center text-center group">
          <div className="relative mb-4">
            <Flame size={64} className="text-orange-500 fill-orange-500 group-hover:scale-110 transition-transform duration-500" />
            <div className="absolute inset-0 blur-xl bg-orange-500/20" />
          </div>
          <div className="text-6xl font-black tabular-nums">{user.streak}</div>
          <div className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 mt-2">Day Streak</div>
        </div>
      </div>

      {/* Main Action Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Progress Summary Line Chart */}
          <div className="bg-white p-8 rounded-[3rem] border-4 border-yellow-100 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
                <TrendingUp className="text-teal-500" size={20} /> Performance Trend
              </h3>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{activitySubtext}</span>
            </div>

            {chartData.length > 0 ? (
              <div className="h-48 w-full relative group/chart">
                 <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full overflow-visible">
                    <defs>
                       <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.2" />
                          <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
                       </linearGradient>
                    </defs>
                    
                    {/* Background Grid Lines */}
                    <line x1="0" y1="25" x2="100" y2="25" stroke="#f1f5f9" strokeWidth="0.5" strokeDasharray="2 2" />
                    <line x1="0" y1="50" x2="100" y2="50" stroke="#f1f5f9" strokeWidth="0.5" strokeDasharray="2 2" />
                    <line x1="0" y1="75" x2="100" y2="75" stroke="#f1f5f9" strokeWidth="0.5" strokeDasharray="2 2" />

                    {/* Area Fill */}
                    <path d={areaPath} fill="url(#chartGradient)" className="transition-all duration-1000 ease-out" />
                    
                    {/* Line Stroke */}
                    <path 
                      d={linePath} 
                      fill="none" 
                      stroke="#0d9488" 
                      strokeWidth="1.5" 
                      vectorEffect="non-scaling-stroke" 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      className="drop-shadow-sm transition-all duration-1000 ease-out"
                    />

                    {/* Interactive Points */}
                    {points.map((p, i) => (
                      <g key={i} className="group/point cursor-pointer">
                        {/* Invisible Hit Target */}
                        <circle cx={p.x} cy={p.y} r="6" fill="transparent" />
                        
                        {/* Visible Point */}
                        <circle 
                          cx={p.x} 
                          cy={p.y} 
                          r={i === points.length - 1 ? 2.5 : 2} 
                          className={`fill-white stroke-teal-600 transition-all duration-300 group-hover/point:scale-150 group-hover/point:stroke-teal-400 ${i === points.length - 1 ? 'stroke-[0.8px] animate-pulse' : 'stroke-[0.5px]'}`}
                          vectorEffect="non-scaling-stroke"
                        />

                        {/* Tooltip Overlay (SVG ForeignObject for HTML content) */}
                        <foreignObject 
                          x={p.x - 15} 
                          y={p.y - 20} 
                          width="30" 
                          height="30" 
                          className="overflow-visible pointer-events-none"
                        >
                           <div className="flex flex-col items-center justify-end h-full transform transition-all duration-300 opacity-0 translate-y-2 group-hover/point:opacity-100 group-hover/point:translate-y-0">
                             <div className="bg-slate-800/90 text-white text-[7px] font-bold py-0.5 px-1.5 rounded shadow-sm whitespace-nowrap mb-1">
                               {p.session.xp} XP
                             </div>
                           </div>
                        </foreignObject>
                      </g>
                    ))}
                 </svg>

                 {/* X-Axis Labels */}
                 <div className="absolute bottom-0 left-0 w-full flex justify-between text-[9px] font-semibold text-slate-400/60 uppercase tracking-wide px-2">
                    {chartData.map((d, i) => (
                      <div key={i} style={{ 
                        transform: i === 0 ? 'translateX(0)' : (i === chartData.length - 1 ? 'translateX(0)' : 'translateX(0)'),
                        textAlign: i === 0 ? 'left' : (i === chartData.length - 1 ? 'right' : 'center')
                      }}>
                        {new Date(d.date).toLocaleDateString(undefined, { weekday: 'short' })}
                      </div>
                    ))}
                 </div>
              </div>
            ) : (
              <div className="h-48 flex flex-col items-center justify-center border-4 border-dashed border-slate-100 rounded-[2rem] text-slate-300">
                <History size={48} className="mb-2 opacity-20" />
                <p className="font-bold uppercase tracking-widest text-xs">No runs recorded. Time to set your baseline!</p>
              </div>
            )}
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-teal-50 p-8 rounded-[2.5rem] border-2 border-teal-100 flex flex-col items-center text-center">
              <Award className="text-teal-600 mb-2" size={32} />
              <div className="text-3xl font-black text-teal-900">{user.totalWorkouts}</div>
              <div className="text-[10px] font-black text-teal-600 uppercase tracking-widest">Total Runs</div>
            </div>
            <div className="bg-indigo-50 p-8 rounded-[2.5rem] border-2 border-indigo-100 flex flex-col items-center text-center">
              <Target className="text-indigo-600 mb-2" size={32} />
              <div className="text-3xl font-black text-indigo-900">{user.currentDifficulty}</div>
              <div className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Current Level</div>
            </div>
          </div>
        </div>

        {/* Start Workout Button Card */}
        <div className="flex flex-col gap-6">
          <button 
            onClick={onStartWorkout}
            className="flex-1 bg-slate-900 text-white p-10 rounded-[3rem] shadow-2xl hover:bg-teal-600 transition-all group flex flex-col items-center justify-center text-center relative overflow-hidden active:scale-[0.98]"
          >
            <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-teal-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-white/20 transition-all duration-500 shadow-xl">
              <Play fill="white" size={40} className="ml-1" />
            </div>
            <h3 className="text-3xl font-black tracking-tight mb-2 uppercase italic">Start Today's Run</h3>
            <p className="text-slate-400 group-hover:text-teal-100 text-sm font-bold max-w-[200px] leading-snug">
              Adaptive difficulty set to <span className="text-white">{user.currentDifficulty}</span>. Ready?
            </p>
            <div className="mt-8 flex items-center gap-2 text-teal-400 font-black text-xs uppercase tracking-[0.3em]">
              Initialize Vision <ChevronRight size={16} />
            </div>
          </button>

          <div className="bg-white p-8 rounded-[2.5rem] border-4 border-yellow-100 shadow-lg flex items-center gap-4">
            <div className="p-3 bg-yellow-50 rounded-2xl text-yellow-600">
              <Zap size={24} />
            </div>
            <div>
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pro Tip</div>
              <p className="text-xs font-bold text-slate-700">Consistency is key. 10 minutes every day beats 2 hours once a week.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
