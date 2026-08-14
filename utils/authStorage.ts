
export interface WorkoutSession {
  date: string;
  xp: number;
  success: boolean;
  difficulty: 'EASY' | 'NORMAL' | 'HARD';
  postureScore: number; // Percentage of good reps
  calories: number;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  createdAt: string;
  onboardingCompleted: boolean;
  calibrationData: any | null;
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  activityLevel?: string;
  healthModifiers?: string[];
  environment?: string;
  mode?: string;
  // Dashboard & Progress fields
  currentDifficulty: 'EASY' | 'NORMAL' | 'HARD';
  streak: number;
  totalWorkouts: number;
  lastWorkoutDate: string | null;
  workoutHistory: WorkoutSession[];
}

const USERS_KEY = 'prana_users';
const SESSION_KEY = 'prana_session';

export const authStorage = {
  getUsers: (): UserProfile[] => {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [];
  },

  saveUser: (user: UserProfile) => {
    const users = authStorage.getUsers();
    const index = users.findIndex(u => u.uid === user.uid);
    if (index !== -1) {
      users[index] = user;
    } else {
      users.push(user);
    }
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },

  getUserByEmail: (email: string): UserProfile | undefined => {
    return authStorage.getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
  },

  setSession: (user: UserProfile | null) => {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  },

  getSession: (): UserProfile | null => {
    const data = localStorage.getItem(SESSION_KEY);
    return data ? JSON.parse(data) : null;
  }
};
