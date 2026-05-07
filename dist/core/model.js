"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Model = void 0;
const utils_1 = require("../utils");
const queryBuilder_1 = require("./queryBuilder");
class Model {
    static tableName;
    static db;
    static query() {
        if (!this.db)
            throw new utils_1.EmberError("Database not initialized for model.");
        return new queryBuilder_1.QueryBuilderV2(this.tableName, this.db);
    }
    static async find(id) {
        const results = await this.query().where('id', '=', id).limit(1).get();
        return results[0] ?? null;
    }
}
exports.Model = Model;
