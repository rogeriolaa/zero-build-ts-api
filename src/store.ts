// src/store.ts — Explicit fields instead of constructor parameter properties.
import { randomUUID } from 'node:crypto';
import { TaskStatus } from './types.ts';
import type { CreateTaskInput, Task } from './types.ts';

export class TaskStore {
  private readonly items: Map<string, Task>;

  constructor(seed: Task[] = []) {
    this.items = new Map(seed.map((task) => [task.id, task]));
  }

  list(): Task[] {
    return Array.from(this.items.values());
  }

  get(id: string): Task | undefined {
    return this.items.get(id);
  }

  create(input: CreateTaskInput): Task {
    const task: Task = {
      id: randomUUID(),
      title: input.title.trim(),
      status: TaskStatus.Todo,
      createdAt: new Date().toISOString(),
    };
    this.items.set(task.id, task);
    return task;
  }

  updateStatus(id: string, status: TaskStatus): Task | undefined {
    const existing = this.items.get(id);
    if (!existing) return undefined;
    const updated: Task = { ...existing, status };
    this.items.set(id, updated);
    return updated;
  }

  remove(id: string): boolean {
    return this.items.delete(id);
  }
}
