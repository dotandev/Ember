"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasOne = hasOne;
const core_1 = require("../core");
function hasOne(relatedModel, foreignKey, localKey = "id") {
    return async function (parentInstance, db) {
        const relatedTable = relatedModel.tableName;
        const query = new core_1.QueryBuilderV2(relatedTable, db);
        const results = await query.where(foreignKey, '=', parentInstance[localKey]).limit(1).get();
        return results[0] ?? null;
    };
}
