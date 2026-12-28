// WORKS natively in Node.js: explicit higher-order function composition.
function withLogging<TArgs extends unknown[], TResult>(
  name: string,
  fn: (...args: TArgs) => TResult,
): (...args: TArgs) => TResult {
  return (...args) => {
    console.log(`calling ${name}`);
    return fn(...args);
  };
}

const ping = withLogging('ping', (): string => 'pong');
console.log(ping());
