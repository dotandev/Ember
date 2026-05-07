"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.belongsTo = belongsTo;
const core_1 = require("../core");
function belongsTo(relatedModel, foreignKey, localKey = "id") {
    return async function (parentInstance, db) {
        const relatedTable = relatedModel.tableName;
        if (!relatedTable)
            throw new Error("Related model table name not defined");
        const query = new core_1.QueryBuilderV2(relatedTable, db);
        const results = await query.where(localKey, '=', parentInstance[foreignKey]).limit(1).get();
        return results[0] ?? null;
    };
}
