// FAILS in Node.js type stripping: ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX
// Namespaces with runtime values compile into an IIFE.
namespace Validation {
  export function isNonEmpty(value: string): boolean {
    return value.trim().length > 0;
  }
}

console.log(Validation.isNonEmpty('ok'));
