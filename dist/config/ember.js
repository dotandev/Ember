"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateConfig = validateConfig;
const utils_1 = require("../utils");
function validateConfig(config) {
    if (!config.client || !config.connectionString) {
        throw new utils_1.EmberError('Invalid Ember configuration.');
    }
    return {
        client: config.client,
        connectionString: config.connectionString,
        pool: config.pool ?? { min: 1, max: 5 },
    };
}
