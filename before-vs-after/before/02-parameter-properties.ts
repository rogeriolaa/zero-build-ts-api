// FAILS in Node.js type stripping: ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX
// Parameter properties generate `this.prefix = prefix` assignments at runtime.
class Logger {
  constructor(private readonly prefix: string) {}
  log(msg: string): void {
    console.log(`[${this.prefix}] ${msg}`);
  }
}

new Logger('api').log('booted');
