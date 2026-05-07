"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EntitiesMetadata = void 0;
exports.Entity = Entity;
exports.Column = Column;
const utils_1 = require("../utils");
exports.EntitiesMetadata = new Map();
function Entity(options = {}) {
    return function (target) {
        exports.EntitiesMetadata.set(target, { ...options, columns: new Map() });
    };
}
function Column(options) {
    return function (target, propertyKey) {
        const entity = exports.EntitiesMetadata.get(target.constructor);
        if (!entity) {
            throw new utils_1.EmberError(`Entity not defined for ${target.constructor.name}`);
        }
        entity.columns.set(propertyKey, options);
    };
}
