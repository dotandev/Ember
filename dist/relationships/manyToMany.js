"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.manyToMany = manyToMany;
const core_1 = require("../core");
function manyToMany(relatedModel, pivotTable, pivotLocalKey, pivotForeignKey, localKey = "id", relatedKey = "id") {
    return async function (parentInstance, db) {
        const relatedTable = relatedModel.tableName;
        if (!relatedTable)
            throw new Error("Related model table name not defined");
        const query = new core_1.QueryBuilderV2(relatedTable, db);
        const results = await query
            .join(pivotTable, `${pivotTable}.${pivotForeignKey}`, '=', `${relatedTable}.${String(relatedKey)}`)
            .where(`${pivotTable}.${pivotLocalKey}`, '=', parentInstance[localKey])
            .get();
        return results;
    };
}
