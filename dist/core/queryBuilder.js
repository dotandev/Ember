"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueryBuilderV2 = exports.QueryBuilderV1 = void 0;
const utils_1 = require("../utils");
class QueryBuilderV1 {
    tableName;
    db;
    conditions = [];
    params = [];
    limitNumber;
    orderClause;
    eagerRelations;
    constructor(tableName, db) {
        this.tableName = tableName;
        this.db = db;
    }
    where(field, operator, value) {
        this.conditions.push(`${String(field)} ${operator} ?`);
        this.params.push(value);
        return this;
    }
    orderBy(field, direction = 'asc') {
        this.orderClause = `ORDER BY ${String(field)} ${direction.toUpperCase()}`;
        return this;
    }
    limit(limit) {
        this.limitNumber = limit;
        return this;
    }
    with(relations) {
        this.eagerRelations = relations;
        return this;
    }
    async get() {
        const { sql, params } = this.buildSelectSQL();
        const result = await this.db.query(sql, params);
        return result.rows;
    }
    async first() {
        this.limitNumber = 1;
        const rows = await this.get();
        return rows.length ? rows[0] : null;
    }
    async insert(data) {
        const keys = Object.keys(data);
        const placeholders = keys.map(() => '?').join(', ');
        const values = Object.values(data);
        const sql = `INSERT INTO ${this.tableName} (${keys.join(', ')}) VALUES (${placeholders})`;
        await this.db.execute(sql, values);
    }
    async update(data) {
        if (this.conditions.length === 0)
            throw new utils_1.EmberError("Update requires at least one condition.");
        const keys = Object.keys(data);
        const setClause = keys.map(key => `${key} = ?`).join(', ');
        const values = Object.values(data);
        const sql = `UPDATE ${this.tableName} SET ${setClause} WHERE ${this.conditions.join(' AND ')}`;
        await this.db.execute(sql, [...values, ...this.params]);
    }
    async delete() {
        if (this.conditions.length === 0)
            throw new utils_1.EmberError("Delete requires at least one condition.");
        const sql = `DELETE FROM ${this.tableName} WHERE ${this.conditions.join(' AND ')}`;
        await this.db.execute(sql, this.params);
    }
    buildSelectSQL() {
        let sql = `SELECT ${this.tableName}.* FROM ${this.tableName}`;
        const joins = [];
        if (this.eagerRelations?.length) {
            for (const relation of this.eagerRelations) {
                const foreignKey = `${relation}Id`;
                const relatedTable = relation;
                joins.push(`LEFT JOIN ${relatedTable} ON ${this.tableName}.${foreignKey} = ${relatedTable}.id`);
                sql = sql.replace(`${this.tableName}.*`, `${this.tableName}.*, ${relatedTable}.* AS ${relatedTable}__data`);
            }
        }
        if (joins.length)
            sql += ` ${joins.join(' ')}`;
        if (this.conditions.length)
            sql += ` WHERE ${this.conditions.join(' AND ')}`;
        if (this.orderClause)
            sql += ` ${this.orderClause}`;
        if (this.limitNumber !== undefined)
            sql += ` LIMIT ${this.limitNumber}`;
        return { sql, params: this.params };
    }
}
exports.QueryBuilderV1 = QueryBuilderV1;
class QueryBuilderV2 {
    tableName;
    db;
    conditions = [];
    params = [];
    limitNumber;
    orderClause;
    eagerRelations = [];
    manualJoins = [];
    selectClauses = [];
    static relationMap = {};
    constructor(tableName, db) {
        this.tableName = tableName;
        this.db = db;
    }
    static registerRelations(model, relations) {
        QueryBuilderV2.relationMap[model] = relations;
    }
    where(field, operator, value) {
        this.conditions.push(`${String(field)} ${operator} ?`);
        this.params.push(value);
        return this;
    }
    orderBy(field, direction = 'asc') {
        this.orderClause = `ORDER BY ${String(field)} ${direction.toUpperCase()}`;
        return this;
    }
    limit(limit) {
        this.limitNumber = limit;
        return this;
    }
    with(relations) {
        this.eagerRelations = relations;
        return this;
    }
    select(fields) {
        this.selectClauses.push(...fields);
        return this;
    }
    join(table, first, operator, second) {
        this.manualJoins.push(`JOIN ${table} ON ${first} ${operator} ${second}`);
        return this;
    }
    async first() {
        this.limitNumber = 1;
        const rows = await this.get();
        return rows.length > 0 ? rows[0] : null;
    }
    async insert(data) {
        const keys = Object.keys(data);
        const values = Object.values(data);
        const placeholders = keys.map(() => '?').join(', ');
        const sql = `INSERT INTO ${this.tableName} (${keys.join(', ')}) VALUES (${placeholders})`;
        await this.db.execute(sql, values);
    }
    async update(data) {
        const updates = Object.keys(data).map(key => `${key} = ?`).join(', ');
        const sql = `UPDATE ${this.tableName} SET ${updates} WHERE ${this.conditions.join(' AND ')}`;
        await this.db.execute(sql, [...Object.values(data), ...this.params]);
    }
    async delete() {
        const sql = `DELETE FROM ${this.tableName} WHERE ${this.conditions.join(' AND ')}`;
        await this.db.execute(sql, this.params);
    }
    async get() {
        const rootModel = this.tableName;
        const aliasPrefix = (path) => path.replace(/\./g, '__');
        const selectFields = this.selectClauses.length > 0 ? [...this.selectClauses] : [`${rootModel}.*`];
        const joins = [...this.manualJoins];
        const processRelationPath = (path, parentTable, parentAlias, configMap) => {
            const segments = path.split('.');
            let currentAlias = parentAlias;
            let currentTable = parentTable;
            let currentRelations = configMap;
            segments.forEach((segment, i) => {
                const rel = currentRelations[segment];
                if (!rel)
                    throw new utils_1.EmberError(`Unknown relation "${segment}" on model "${currentTable}"`);
                const alias = aliasPrefix(segments.slice(0, i + 1).join('.'));
                selectFields.push(...[`id`, `name`, `title`, `text`].map(field => `${rel.table}.${field} AS ${alias}__${field}`));
                const join = rel.type === 'hasOne'
                    ? `LEFT JOIN ${rel.table} AS ${alias} ON ${alias}.${rel.foreignKey} = ${currentAlias}.${rel.localKey}`
                    : `LEFT JOIN ${rel.table} AS ${alias} ON ${alias}.${rel.localKey} = ${currentAlias}.${rel.foreignKey}`;
                joins.push(join);
                currentAlias = alias;
                currentTable = rel.table;
                currentRelations = rel.relatedRelations ?? {};
            });
        };
        const relations = QueryBuilderV2.relationMap[rootModel] ?? {};
        for (const relationPath of this.eagerRelations) {
            processRelationPath(relationPath, rootModel, rootModel, relations);
        }
        let sql = `SELECT ${selectFields.join(', ')} FROM ${rootModel}`;
        if (joins.length)
            sql += ` ${joins.join(' ')}`;
        if (this.conditions.length)
            sql += ` WHERE ${this.conditions.join(' AND ')}`;
        if (this.orderClause)
            sql += ` ${this.orderClause}`;
        if (this.limitNumber !== undefined)
            sql += ` LIMIT ${this.limitNumber}`;
        const result = await this.db.query(sql, this.params);
        return deserializeRows(result.rows);
    }
    buildSelectSQL() {
        let sql = `SELECT ${this.tableName}.* FROM ${this.tableName}`;
        const joins = [];
        if (this.eagerRelations?.length) {
            for (const relation of this.eagerRelations) {
                const foreignKey = `${relation}Id`;
                const relatedTable = relation;
                joins.push(`LEFT JOIN ${relatedTable} ON ${this.tableName}.${foreignKey} = ${relatedTable}.id`);
                sql = sql.replace(`${this.tableName}.*`, `${this.tableName}.*, ${relatedTable}.* AS ${relatedTable}__data`);
            }
        }
        if (joins.length)
            sql += ` ${joins.join(' ')}`;
        if (this.conditions.length)
            sql += ` WHERE ${this.conditions.join(' AND ')}`;
        if (this.orderClause)
            sql += ` ${this.orderClause}`;
        if (this.limitNumber !== undefined)
            sql += ` LIMIT ${this.limitNumber}`;
        return { sql, params: this.params };
    }
}
exports.QueryBuilderV2 = QueryBuilderV2;
// Utility: turn flat rows into nested objects
function deserializeRows(rows) {
    const resultMap = new Map();
    for (const row of rows) {
        const root = {};
        const nested = {};
        for (const key in row) {
            if (!key.includes('__')) {
                root[key] = row[key];
            }
            else {
                const parts = key.split('__');
                let current = nested;
                parts.forEach((part, i) => {
                    if (i === parts.length - 1) {
                        current[part] = row[key];
                    }
                    else {
                        current[part] ??= {};
                        current = current[part];
                    }
                });
            }
        }
        const id = root.id;
        const existing = resultMap.get(id);
        if (!existing) {
            mergeDeep(root, nested);
            resultMap.set(id, root);
        }
        else {
            mergeDeep(existing, nested); // handles array push for hasMany if needed
        }
    }
    return Array.from(resultMap.values());
}
function mergeDeep(target, source) {
    for (const key in source) {
        if (Array.isArray(source[key])) {
            target[key] = [...(target[key] || []), ...source[key]];
        }
        else if (typeof source[key] === 'object' && source[key] !== null) {
            target[key] ??= {};
            mergeDeep(target[key], source[key]);
        }
        else {
            target[key] = source[key];
        }
    }
}
