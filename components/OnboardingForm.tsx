
import React, { useState } from 'react';
import { User, Heart, Zap, ChevronRight, Activity, Smile, Dumbbell, Home } from 'lucide-react';

interface UserData {
  age: number;
  gender: string;
  height: number;
  weight: number;
  activityLevel: 'sedentary' | 'moderate' | 'active' | '';
  healthModifiers: string[];
  environment: 'small' | 'large';
  mode: 'standard' | 'silent' | 'beast' | 'senior';
}

interface Props {
  onComplete: (data: UserData) => void;
}

const HEALTH_OPTIONS = [
  { id: 'asthma', label: 'Asthma', icon: '🫁' },
  { id: 'knee_pain', label: 'Knee Pain', icon: '🦵' },
  { id: 'back_pain', label: 'Back Pain', icon: '🦴' },
  { id: 'heart_condition', label: 'Heart History', icon: '❤️' },
];

export const OnboardingForm: React.FC<Props> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<UserData>({
    age: 25,
    gender: 'other',
    height: 175,
    weight: 70,
    activityLevel: '',
    healthModifiers: [],
    environment: 'large',
    mode: 'standard',
  });

  const toggleHealth = (id: string) => {
    setData(prev => ({
      ...prev,
      healthModifiers: prev.healthModifiers.includes(id)
        ? prev.healthModifiers.filter(m => m !== id)
        : [...prev.healthModifiers, id],
    }));
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] shadow-xl shadow-teal-100/50 border-4 border-white ring-4 ring-yellow-50">
      <div className="flex justify-between items-center mb-6 md:mb-8 sticky top-0 bg-white/95 backdrop-blur-sm z-10 py-2">
        <div className="flex items-center gap-2">
          <div className="bg-rose-100 p-2 rounded-full text-rose-500">
            <Smile size={20} />
          </div>
          <span className="font-black text-xs text-rose-400 uppercase tracking-widest">Profile Configuration — Step {step} of 3</span>
        </div>
        <div className="flex gap-2">
          {[1, 2, 3].map(s => (
            <div key={s} className={`h-2 w-6 md:w-8 rounded-full transition-all ${s <= step ? 'bg-teal-500' : 'bg-slate-100'}`} />
          ))}
        </div>
      </div>

      <div className="min-h-[300px]">
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
            <h3 className="text-2xl md:text-3xl font-black text-slate-800 flex items-center gap-3">
               Physical Stats
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputGroup label="Age">
                <input 
                  type="number" 
                  value={data.age}
                  onChange={e => setData({...data, age: parseInt(e.target.value)})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 focus:ring-4 ring-teal-100 focus:border-teal-400 outline-none transition-all font-bold text-slate-700"
                />
              </InputGroup>
              <InputGroup label="Gender">
                <select 
                  value={data.gender}
                  onChange={e => setData({...data, gender: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 focus:ring-4 ring-teal-100 focus:border-teal-400 outline-none transition-all font-bold text-slate-700"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </InputGroup>
              <InputGroup label="Height (cm)">
                <input 
                  type="number" 
                  value={data.height}
                  onChange={e => setData({...data, height: parseInt(e.target.value)})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 focus:ring-4 ring-teal-100 focus:border-teal-400 outline-none transition-all font-bold text-slate-700"
                />
              </InputGroup>
              <InputGroup label="Weight (kg)">
                <input 
                  type="number" 
                  value={data.weight}
                  onChange={e => setData({...data, weight: parseInt(e.target.value)})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 focus:ring-4 ring-teal-100 focus:border-teal-400 outline-none transition-all font-bold text-slate-700"
                />
              </InputGroup>
              <InputGroup label="Current Activity">
                <select 
                  value={data.activityLevel}
                  onChange={e => setData({...data, activityLevel: e.target.value as any})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 focus:ring-4 ring-teal-100 focus:border-teal-400 outline-none transition-all font-bold text-slate-700"
                >
                  <option value="" disabled>Select Level...</option>
                  <option value="sedentary">Sedentary</option>
                  <option value="moderate">Moderate</option>
                  <option value="active">Active</option>
                </select>
              </InputGroup>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
            <h3 className="text-2xl md:text-3xl font-black text-slate-800">Medical Considerations</h3>
            <p className="text-slate-500 font-medium">Select any that apply so the AI can adjust your session.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {HEALTH_OPTIONS.map(opt => (
                <button
                  key={opt.id}
                  onClick={() => toggleHealth(opt.id)}
                  className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all shadow-sm ${
                    data.healthModifiers.includes(opt.id)
                      ? 'bg-rose-50 border-rose-400 text-rose-600'
                      : 'bg-white border-slate-100 text-slate-500'
                  }`}
                >
                  <span className="text-2xl">{opt.icon}</span>
                  <span className="font-bold text-sm">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
            <h3 className="text-2xl md:text-3xl font-black text-slate-800">Gameplay Environment</h3>
            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-xs text-slate-400 uppercase font-black tracking-widest">Play Space</label>
                <div className="flex gap-3">
                  {['small', 'large'].map(s => (
                    <button
                      key={s}
                      onClick={() => setData({...data, environment: s as any})}
                      className={`flex-1 py-4 rounded-2xl border-2 capitalize transition-all font-bold ${
                        data.environment === s 
                        ? 'bg-lime-50 border-lime-500 text-lime-700' 
                        : 'bg-white border-slate-100 text-slate-400'
                      }`}
                    >
                      {s} Room
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-xs text-slate-400 uppercase font-black tracking-widest">Exercise Intensity</label>
                <div className="grid grid-cols-2 gap-3">
                  {['standard', 'silent', 'beast', 'senior'].map(m => (
                    <button
                      key={m}
                      onClick={() => setData({...data, mode: m as any})}
                      className={`py-3 rounded-2xl border-2 capitalize transition-all font-bold text-sm ${
                        data.mode === m 
                        ? 'bg-teal-50 border-teal-500 text-teal-700 shadow-md' 
                        : 'bg-white border-slate-100 text-slate-400'
                      }`}
                    >
                      {m} Mode
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-10 flex justify-between items-center pt-8 border-t border-slate-100">
        {step > 1 ? (
          <button onClick={() => setStep(step - 1)} className="text-slate-400 hover:text-slate-600 font-bold px-4">Back</button>
        ) : <div />}
        
        <button
          onClick={() => {
            if (step === 1 && data.activityLevel === '') return alert("Activity level required.");
            step < 3 ? setStep(step + 1) : onComplete(data);
          }}
          className="flex items-center gap-2 bg-slate-900 text-white px-8 py-4 rounded-2xl font-black hover:bg-teal-600 transition-all shadow-xl"
        >
          {step === 3 ? 'Save Profile & Start' : 'Next Step'} <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
};

const InputGroup = ({label, children}: any) => (
  <div className="space-y-2">
    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
    {children}
  </div>
);
