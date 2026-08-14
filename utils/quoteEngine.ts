
const QUOTES = [
  "The only bad workout is the one that didn't happen.",
  "Your body can stand almost anything. It’s your mind that you have to convince.",
  "Fitness is not about being better than someone else. It’s about being better than you were yesterday.",
  "Action is the foundational key to all success.",
  "Don’t stop when you’re tired. Stop when you’re done.",
  "Discipline is doing what needs to be done, even if you don't want to do it.",
  "The difference between the impossible and the possible lies in a person’s determination.",
  "Strength does not come from physical capacity. It comes from an indomitable will.",
  "Focus on the goal, not the obstacles.",
  "Small daily improvements over time lead to stunning results."
];

export const getDailyQuote = (): string => {
  const today = new Date().toDateString();
  const seed = today.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return QUOTES[seed % QUOTES.length];
};
