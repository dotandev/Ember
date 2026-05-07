"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmberError = void 0;
class EmberError extends Error {
    constructor(message) {
        super(`[EmberORM] ${message}`);
        this.name = 'EmberORMError';
    }
}
exports.EmberError = EmberError;
