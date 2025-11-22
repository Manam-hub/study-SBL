
export interface BubbleData {
  id: string;
  text: string; // Category Name
  items: string[]; // List of user inputs
  count: number;
  category: string;
  color: string;
  size: number;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface GeminiAnalysis {
  category: string;
  color: string;
  joyScore: number;
}
