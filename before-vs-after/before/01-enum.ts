// FAILS in Node.js type stripping: ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX
// Enums generate a runtime JavaScript object.
enum TaskStatus {
  Todo = 'todo',
  Done = 'done',
}

console.log(TaskStatus.Todo);
