// Each level is split into stages of ten problems. Stage 1 is always open; every later stage
// opens once all problems in the stage before it are solved. Inside an open stage, problems can
// be solved in any order.

import { PROBLEMS, type Level, type Problem } from "./problems";

export const STAGE_SIZE = 10;
export const LEVEL_ORDER: Level[] = ["beginner", "intermediate", "master"];
export const isLevel = (value: string): value is Level => (LEVEL_ORDER as string[]).includes(value);

export interface Stage {
  index: number;
  problems: Problem[];
}

const cache = new Map<Level, Stage[]>();

export function stagesOf(level: Level): Stage[] {
  let stages = cache.get(level);
  if (!stages) {
    const list = PROBLEMS.filter((p) => p.level === level);
    stages = [];
    for (let i = 0; i < list.length; i += STAGE_SIZE) {
      stages.push({ index: stages.length, problems: list.slice(i, i + STAGE_SIZE) });
    }
    cache.set(level, stages);
  }
  return stages;
}

export const stageIndexOf = (problem: Problem) => Math.floor((problem.order - 1) / STAGE_SIZE);

export const stageDone = (stage: Stage, solved: Set<string>) => stage.problems.every((p) => solved.has(p.id));

// How many stages of the level are open, counting from Stage 1.
export function openStageCount(level: Level, solved: Set<string>): number {
  const stages = stagesOf(level);
  let open = 1;
  while (open < stages.length && stageDone(stages[open - 1], solved)) open++;
  return open;
}

// A problem can be opened when its stage is open. Problems solved before stages were locked stay open for review.
export const isOpen = (problem: Problem, solved: Set<string>) =>
  stageIndexOf(problem) < openStageCount(problem.level, solved) || solved.has(problem.id);

// The first unsolved problem in the open stages, or the first problem once everything open is solved.
export function nextProblem(level: Level, solved: Set<string>): Problem {
  const stages = stagesOf(level);
  const open = stages.slice(0, openStageCount(level, solved)).flatMap((s) => s.problems);
  return open.find((p) => !solved.has(p.id)) ?? stages[0].problems[0];
}
