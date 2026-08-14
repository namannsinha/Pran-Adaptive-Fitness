
import React, { createContext, useContext, useState, useEffect } from 'react';
import { authStorage, UserProfile } from '../utils/authStorage';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = authStorage.getSession();
    if (session) {
      setUser(session);
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const existingUser = authStorage.getUserByEmail(email);
    if (!existingUser) {
      throw new Error('User not found.');
    }
    setUser(existingUser);
    authStorage.setSession(existingUser);
  };

  const signup = async (name: string, email: string, password: string) => {
    const existingUser = authStorage.getUserByEmail(email);
    if (existingUser) {
      throw new Error('User already exists.');
    }

    const newUser: UserProfile = {
      uid: Math.random().toString(36).substr(2, 9),
      name,
      email,
      createdAt: new Date().toISOString(),
      onboardingCompleted: false,
      calibrationData: null,
      currentDifficulty: 'NORMAL',
      streak: 0,
      totalWorkouts: 0,
      lastWorkoutDate: null,
      workoutHistory: []
    };

    authStorage.saveUser(newUser);
    setUser(newUser);
    authStorage.setSession(newUser);
  };

  const logout = () => {
    setUser(null);
    authStorage.setSession(null);
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    const updatedUser = { ...user, ...data };
    setUser(updatedUser);
    authStorage.saveUser(updatedUser);
    authStorage.setSession(updatedUser);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
