// WORKS natively in Node.js: plain ES module exports instead of runtime namespaces.
export function isNonEmpty(value: string): boolean {
  return value.trim().length > 0;
}

console.log(isNonEmpty('ok'));
