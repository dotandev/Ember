"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Logger = void 0;
class Logger {
    static info(message) {
        console.info(`[INFO] ${message}`);
    }
    static success(message) {
        console.log(`[SUCCESS] ${message}`);
    }
    static error(message) {
        console.error(`[ERROR] ${message}`);
    }
}
exports.Logger = Logger;
