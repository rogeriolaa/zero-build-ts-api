// src/types.ts — Pure erasable TypeScript: zero runtime syntax emitted.
export const TaskStatus = {
  Todo: 'todo',
  InProgress: 'in_progress',
  Done: 'done',
} as const;

export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  createdAt: string;
}

export interface CreateTaskInput {
  title: string;
}

export interface UpdateStatusInput {
  status: TaskStatus;
}

export function isTaskStatus(value: unknown): value is TaskStatus {
  return (
    value === TaskStatus.Todo ||
    value === TaskStatus.InProgress ||
    value === TaskStatus.Done
  );
}
