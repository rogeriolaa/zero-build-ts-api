// WORKS natively in Node.js: explicit field declaration + assignment.
class Logger {
  private readonly prefix: string;

  constructor(prefix: string) {
    this.prefix = prefix;
  }

  log(msg: string): void {
    console.log(`[${this.prefix}] ${msg}`);
  }
}

new Logger('api').log('booted');
