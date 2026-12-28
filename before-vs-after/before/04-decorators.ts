// FAILS in Node.js type stripping: SyntaxError / parser error
// Decorators are not transformed in strip-only mode.
function Logged(_target: unknown, ctx: ClassMethodDecoratorContext) {
  return function (this: unknown, ...args: unknown[]) {
    console.log(`calling ${String(ctx.name)}`);
  };
}

class Service {
  @Logged
  ping(): string {
    return 'pong';
  }
}

console.log(new Service().ping());
