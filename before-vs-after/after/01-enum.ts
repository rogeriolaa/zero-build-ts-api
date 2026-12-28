// WORKS natively in Node.js: `as const` is plain JS + erasable type union.
export const TaskStatus = {
  Todo: 'todo',
  Done: 'done',
} as const;

export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

const current: TaskStatus = TaskStatus.Todo;
console.log(current);
