

export class EmberError extends Error {
    constructor(message: string) {
      super(`[EmberORM] ${message}`);
      this.name = 'EmberORMError';
    }
  }
  