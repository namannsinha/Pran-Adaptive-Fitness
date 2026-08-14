
import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Trophy,
  Loader2,
  XCircle,
  Info,
  Home,
  LogOut,
  Flame
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import { useAuth } from './auth/AuthContext';
import { AuthScreen } from './components/AuthScreen';
import { OnboardingForm } from './components/OnboardingForm';
import { CalibrationScreen } from './components/CalibrationScreen';
import { WorkoutEngine, PostureReport } from './components/WorkoutEngine';
import { HomePage } from './components/HomePage';
import { calculateNextDifficulty, getDifficultyModifier } from './utils/difficultyEngine';
import { WorkoutSession } from './utils/authStorage';

declare global {
  interface Window {
    Pose: any;
    drawConnectors: any;
    drawLandmarks: any;
    POSE_CONNECTIONS: any;
  }
}

const App: React.FC = () => {
  const { user, loading: authLoading, logout, updateProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [activeView, setActiveView] = useState<'dashboard' | 'workout'>('dashboard');
  const [gameConfig, setGameConfig] = useState<any>(null);
  const [workoutResults, setWorkoutResults] = useState<any>(null);

  // Auto-handshake when user loads
  useEffect(() => {
    if (user && user.onboardingCompleted && !gameConfig) {
      performAIHandshake(user, false);
    }
  }, [user, user?.currentDifficulty]);

  const performAIHandshake = async (userData: any, isNewRegistration: boolean) => {
    if (isNewRegistration) setLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const difficultyModifier = getDifficultyModifier(userData.currentDifficulty);
      
      const prompt = `Create a personalized प्रण Runner session based on this profile: ${JSON.stringify(userData)}.
      Current level is ${userData.currentDifficulty}.
      Adjust intensity based on age (${userData.age}), health issues (${userData.healthModifiers}), and activity level.
      Return obstacleWeights for: LOW_BARRIER, HIGH_BAR, LEFT_WALL, RIGHT_WALL, PUSHUP_GATE, JACK_BARRIER.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: { 
              difficulty: { type: Type.STRING }, 
              narrative: { type: Type.STRING },
              xpTarget: { type: Type.INTEGER },
              obstacleWeights: {
                type: Type.OBJECT,
                properties: {
                  LOW_BARRIER: { type: Type.NUMBER },
                  HIGH_BAR: { type: Type.NUMBER },
                  LEFT_WALL: { type: Type.NUMBER },
                  RIGHT_WALL: { type: Type.NUMBER },
                  PUSHUP_GATE: { type: Type.NUMBER },
                  JACK_BARRIER: { type: Type.NUMBER }
                }
              }
            }
          }
        }
      });
      const jsonStr = response.text?.trim() || '{}';
      const config = JSON.parse(jsonStr);
      
      // Merge AI config with local difficulty modifiers
      const finalConfig = { 
        ...config, 
        ...userData,
        speedMultiplier: (config.speedMultiplier || 1) * difficultyModifier.speedMultiplier,
        obstacleDensity: (config.obstacleDensity || 1) * difficultyModifier.obstacleDensity,
        xpTarget: Math.floor((config.xpTarget || 1000) * difficultyModifier.xpTargetMultiplier)
      };
      
      setGameConfig(finalConfig);
    } catch (err) {
      setGameConfig({ 
        difficulty: userData.currentDifficulty, 
        xpTarget: userData.mode === 'senior' ? 700 : 1000, 
        narrative: "Welcome back to the run!",
        obstacleWeights: { LOW_BARRIER: 1, HIGH_BAR: 1, LEFT_WALL: 1, RIGHT_WALL: 1, PUSHUP_GATE: 1, JACK_BARRIER: 1 },
        ...userData 
      });
    } finally {
      if (isNewRegistration) setLoading(false);
    }
  };

  const handleWorkoutComplete = async (stats: { totalScore: number; success: boolean; postureReport: PostureReport; calories: number }) => {
    if (!user) return;

    // Calculate posture score as average percentage of good reps across active exercises
    const reports = Object.values(stats.postureReport);
    const totalReps = reports.reduce((acc, r) => acc + r.good + r.poor, 0);
    const goodReps = reports.reduce((acc, r) => acc + r.good, 0);
    const postureScore = totalReps > 0 ? (goodReps / totalReps) * 100 : 100;

    const newSession: WorkoutSession = {
      date: new Date().toISOString(),
      xp: stats.totalScore,
      success: stats.success,
      difficulty: user.currentDifficulty,
      postureScore,
      calories: stats.calories
    };

    // Update Streak logic
    const today = new Date().toDateString();
    const lastDate = user.lastWorkoutDate ? new Date(user.lastWorkoutDate).toDateString() : null;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toDateString();

    let newStreak = user.streak;
    if (lastDate !== today) {
      if (lastDate === yesterdayStr) {
        newStreak += 1;
      } else if (!lastDate) {
        newStreak = 1;
      } else {
        newStreak = 1; // Streak reset
      }
    }

    const nextDifficulty = calculateNextDifficulty(user.currentDifficulty, newSession);

    await updateProfile({
      totalWorkouts: user.totalWorkouts + 1,
      streak: newStreak,
      lastWorkoutDate: newSession.date,
      workoutHistory: [...(user.workoutHistory || []), newSession],
      currentDifficulty: nextDifficulty
    });

    setWorkoutResults(stats);
  };

  const handleReturnToHome = () => {
    setWorkoutResults(null);
    setActiveView('dashboard');
  };

  const handleKillSwitch = (force: boolean = false) => {
    // If forced (from UI button), skip confirmation
    if (force === true || confirm("End run and return to menu?")) {
      handleReturnToHome();
    }
  };

  const handleLogout = () => {
    // Reset local state to ensure no lingering data
    setGameConfig(null);
    setWorkoutResults(null);
    setActiveView('dashboard');
    
    // Call logout directly without blocking confirm dialog
    logout();
  };

  const renderContent = () => {
    if (authLoading || loading) {
      return (
        <div className="flex flex-col items-center justify-center py-40 gap-6">
          <Loader2 className="text-teal-600 animate-spin" size={64} />
          <h3 className="text-2xl font-black text-slate-700 uppercase tracking-tighter">Syncing Profile...</h3>
        </div>
      );
    }

    if (!user) {
      return <AuthScreen />;
    }

    if (workoutResults) {
      return renderResultScreen();
    }

    if (!user.onboardingCompleted) {
      return (
        <OnboardingForm onComplete={async (data) => {
          setLoading(true);
          const profileUpdate = { ...data, onboardingCompleted: true };
          await updateProfile(profileUpdate);
          await performAIHandshake(profileUpdate, true);
        }} />
      );
    }

    if (!user.calibrationData) {
      return (
        <CalibrationScreen 
          gameConfig={gameConfig}
          onComplete={async (data) => {
            await updateProfile({ calibrationData: data });
          }} 
        />
      );
    }

    if (activeView === 'dashboard') {
      return <HomePage user={user} onStartWorkout={() => setActiveView('workout')} />;
    }

    return (
      <WorkoutEngine 
        gameConfig={gameConfig} 
        calibrationData={user.calibrationData} 
        onComplete={handleWorkoutComplete} 
        onExit={handleKillSwitch} 
      />
    );
  };

  const renderResultScreen = () => (
    <div className="max-w-4xl mx-auto text-center px-4 animate-in zoom-in-95 duration-700">
      <div className={`bg-white p-12 md:p-16 rounded-[4rem] border-8 shadow-2xl relative overflow-hidden ${workoutResults.success ? 'border-teal-100' : 'border-rose-100'}`}>
        <div className={`p-6 rounded-full inline-block mb-8 ${workoutResults.success ? 'bg-teal-100 text-teal-500' : 'bg-rose-100 text-rose-500'}`}>
          {workoutResults.success ? <Trophy size={80} /> : <XCircle size={80} />}
        </div>
        <h2 className="text-5xl font-black mb-2 uppercase tracking-tighter">{workoutResults.success ? 'Run Complete!' : 'Sync Failed'}</h2>
        <div className="text-8xl font-black text-slate-900 mb-4 tabular-nums">{workoutResults.totalScore} <span className="text-2xl text-slate-400">XP</span></div>
        
        {/* Calories Card */}
        <div className="inline-flex items-center gap-3 bg-orange-50 px-8 py-4 rounded-3xl border border-orange-100 mb-8">
           <Flame className="text-orange-500 fill-orange-500" size={32} />
           <div>
              <div className="text-xs font-black text-orange-400 uppercase tracking-widest">Est. Calories</div>
              <div className="text-3xl font-black text-slate-800 tabular-nums">{workoutResults.calories}</div>
           </div>
        </div>
        
        {workoutResults.postureReport && renderPostureReport(workoutResults.postureReport)}

        <div className="flex flex-col md:flex-row gap-4 justify-center mt-12">
          <button onClick={handleReturnToHome} className="bg-slate-900 text-white px-16 py-6 rounded-3xl font-black text-xl hover:bg-slate-800 transition-all shadow-xl active:scale-95 flex items-center justify-center gap-3">
            <Home size={20} /> RETURN TO DASHBOARD
          </button>
        </div>
      </div>
    </div>
  );

  const renderPostureReport = (report: PostureReport) => {
    const tips: string[] = [];
    if (report.SQUAT.poor > 0) tips.push(`Squats: Depth was shallow. Tip: Lower hips further.`);
    if (report.PUSHUP.poor > 0) tips.push(`Push-ups: Alignment issues. Tip: Straight back.`);
    if (report.JUMP.poor > 0) tips.push(`Jumps: Landing too heavy. Tip: Soften impact.`);
    if (tips.length === 0) return null;

    return (
      <div className="bg-slate-50 p-8 rounded-[3rem] border border-slate-200 mt-12 text-left shadow-inner">
        <h4 className="font-black uppercase text-lg mb-4 flex items-center gap-2">
           <Info className="text-indigo-500" /> Training Feedback
        </h4>
        <div className="space-y-3">
          {tips.map((tip, i) => <p key={i} className="text-slate-600 font-medium text-sm">● {tip}</p>)}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-yellow-50 text-slate-800 font-sans pb-20 overflow-x-hidden">
      <header className="border-b border-yellow-100 bg-white/80 backdrop-blur-md sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3 cursor-pointer" onClick={handleReturnToHome}>
            <div className="w-10 h-10 bg-teal-600 rounded-2xl rotate-3 flex items-center justify-center shadow-lg shadow-teal-200">
              <Activity className="text-white" size={20} />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900">प्रण</h1>
          </div>
          
          {user && (
            <div className="flex items-center gap-4">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Logged in as</span>
                <span className="text-sm font-bold text-slate-800">{user.name || user.email}</span>
              </div>
              <button 
                onClick={handleLogout}
                className="p-3 bg-slate-100 hover:bg-rose-100 hover:text-rose-500 rounded-2xl transition-all"
              >
                <LogOut size={18} />
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
