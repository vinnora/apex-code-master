// Shared problem types.

export type Level = "beginner" | "intermediate" | "master";

export interface Test {
  expr: string;
  expected: string;
  setup?: string;
}

export interface Problem {
  id: string;
  level: Level;
  order: number;
  title: string;
  topics: string[];
  description: string;
  template: string;
  hints: string[];
  tests: Test[];
  usesModel?: boolean;
}

export type Raw = Omit<Problem, "id" | "level" | "order" | "usesModel">;
