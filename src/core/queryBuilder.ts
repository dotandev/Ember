import { EmberError } from "../utils";
import { Database } from "./database";

type Operator = '=' | '!=' | '<' | '>' | '<=' | '>=' | 'LIKE';

export class QueryBuilderV1<T extends Record<string, any>> {
    private tableName: string;
    private db: Database;
    private conditions: string[] = [];
    private params: any[] = [];
    private limitNumber?: number;
    private orderClause?: string;
    private eagerRelations?: string[];

    constructor(tableName: string, db: Database) {
        this.tableName = tableName;
        this.db = db;
    }

    public where<K extends keyof T>(field: K, operator: Operator, value: T[K]): this {
        this.conditions.push(`${String(field)} ${operator} ?`);
        this.params.push(value);
        return this;
    }

    public orderBy<K extends keyof T>(field: K, direction: 'asc' | 'desc' = 'asc'): this {
        this.orderClause = `ORDER BY ${String(field)} ${direction.toUpperCase()}`;
        return this;
    }

    public limit(limit: number): this {
        this.limitNumber = limit;
        return this;
    }

    public with(relations: string[]): this {
        this.eagerRelations = relations;
        return this;
    }

    public async get(): Promise<T[]> {
        const { sql, params } = this.buildSelectSQL();
        const result = await this.db.query<T>(sql, params);
        return result.rows;
    }

    public async first(): Promise<T | null> {
        this.limitNumber = 1;
        const rows = await this.get();
        return rows.length ? rows[0] : null;
    }

    public async insert(data: Partial<T>): Promise<void> {
        const keys = Object.keys(data);
        const placeholders = keys.map(() => '?').join(', ');
        const values = Object.values(data);
        const sql = `INSERT INTO ${this.tableName} (${keys.join(', ')}) VALUES (${placeholders})`;
        await this.db.execute(sql, values);
    }

    public async update(data: Partial<T>): Promise<void> {
        if (this.conditions.length === 0) throw new EmberError("Update requires at least one condition.");

        const keys = Object.keys(data);
        const setClause = keys.map(key => `${key} = ?`).join(', ');
        const values = Object.values(data);
        const sql = `UPDATE ${this.tableName} SET ${setClause} WHERE ${this.conditions.join(' AND ')}`;
        await this.db.execute(sql, [...values, ...this.params]);
    }

    public async delete(): Promise<void> {
        if (this.conditions.length === 0) throw new EmberError("Delete requires at least one condition.");

        const sql = `DELETE FROM ${this.tableName} WHERE ${this.conditions.join(' AND ')}`;
        await this.db.execute(sql, this.params);
    }

    private buildSelectSQL(): { sql: string; params: any[] } {
        let sql = `SELECT ${this.tableName}.* FROM ${this.tableName}`;
        const joins: string[] = [];

        if (this.eagerRelations?.length) {
            for (const relation of this.eagerRelations) {
                const foreignKey = `${relation}Id`;
                const relatedTable = relation;
                joins.push(`LEFT JOIN ${relatedTable} ON ${this.tableName}.${foreignKey} = ${relatedTable}.id`);
                sql = sql.replace(`${this.tableName}.*`, `${this.tableName}.*, ${relatedTable}.* AS ${relatedTable}__data`);
            }
        }

        if (joins.length) sql += ` ${joins.join(' ')}`;
        if (this.conditions.length) sql += ` WHERE ${this.conditions.join(' AND ')}`;
        if (this.orderClause) sql += ` ${this.orderClause}`;
        if (this.limitNumber !== undefined) sql += ` LIMIT ${this.limitNumber}`;

        return { sql, params: this.params };
    }
}


type RelationConfig = {
    table: string;
    localKey: string;
    foreignKey: string;
    type: 'hasOne' | 'hasMany';
    relatedRelations?: Record<string, RelationConfig>;
};

export class QueryBuilderV2<T> {
    private tableName: string;
    private db: Database;
    private conditions: string[] = [];
    private params: any[] = [];
    private limitNumber?: number;
    private orderClause?: string;
    private eagerRelations: string[] = [];
    private manualJoins: string[] = [];
    private selectClauses: string[] = [];

    private static relationMap: Record<string, Record<string, RelationConfig>> = {};

    constructor(tableName: string, db: Database) {
        this.tableName = tableName;
        this.db = db;
    }

    static registerRelations(model: string, relations: Record<string, RelationConfig>) {
        QueryBuilderV2.relationMap[model] = relations;
    }

    public where<K extends keyof T>(field: K, operator: Operator, value: T[K]): this {
        this.conditions.push(`${String(field)} ${operator} ?`);
        this.params.push(value);
        return this;
    }

    public orderBy<K extends keyof T>(field: K, direction: 'asc' | 'desc' = 'asc'): this {
        this.orderClause = `ORDER BY ${String(field)} ${direction.toUpperCase()}`;
        return this;
    }

    public limit(limit: number): this {
        this.limitNumber = limit;
        return this;
    }

    public with(relations: string[]): this {
        this.eagerRelations = relations;
        return this;
    }

    public select(fields: string[]): this {
        this.selectClauses.push(...fields);
        return this;
    }

    public join(table: string, first: string, operator: string, second: string): this {
        this.manualJoins.push(`JOIN ${table} ON ${first} ${operator} ${second}`);
        return this;
    }

    public async first(): Promise<T | null> {
        this.limitNumber = 1;
        const rows = await this.get();
        return rows.length > 0 ? rows[0] : null;
    }

    public async insert(data: Partial<T>): Promise<void> {
        const keys = Object.keys(data);
        const values = Object.values(data);
        const placeholders = keys.map(() => '?').join(', ');
        const sql = `INSERT INTO ${this.tableName} (${keys.join(', ')}) VALUES (${placeholders})`;
        await this.db.execute(sql, values);
    }

    public async update(data: Partial<T>): Promise<void> {
        const updates = Object.keys(data).map(key => `${key} = ?`).join(', ');
        const sql = `UPDATE ${this.tableName} SET ${updates} WHERE ${this.conditions.join(' AND ')}`;
        await this.db.execute(sql, [...Object.values(data), ...this.params]);
    }

    public async delete(): Promise<void> {
        const sql = `DELETE FROM ${this.tableName} WHERE ${this.conditions.join(' AND ')}`;
        await this.db.execute(sql, this.params);
    }

    public async get(): Promise<T[]> {
        const rootModel = this.tableName;
        const aliasPrefix = (path: string) => path.replace(/\./g, '__');
        const selectFields = this.selectClauses.length > 0 ? [...this.selectClauses] : [`${rootModel}.*`];
        const joins: string[] = [...this.manualJoins];

        const processRelationPath = (path: string, parentTable: string, parentAlias: string, configMap: any) => {
            const segments = path.split('.');
            let currentAlias = parentAlias;
            let currentTable = parentTable;
            let currentRelations = configMap;

            segments.forEach((segment, i) => {
                const rel = currentRelations[segment];
                if (!rel) throw new EmberError(`Unknown relation "${segment}" on model "${currentTable}"`);

                const alias = aliasPrefix(segments.slice(0, i + 1).join('.'));
                selectFields.push(
                    ...[`id`, `name`, `title`, `text`].map(field => `${rel.table}.${field} AS ${alias}__${field}`)
                );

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
        if (joins.length) sql += ` ${joins.join(' ')}`;
        if (this.conditions.length) sql += ` WHERE ${this.conditions.join(' AND ')}`;
        if (this.orderClause) sql += ` ${this.orderClause}`;
        if (this.limitNumber !== undefined) sql += ` LIMIT ${this.limitNumber}`;

        const result = await this.db.query(sql, this.params);
        return deserializeRows(result.rows);
    }

    private buildSelectSQL(): { sql: string; params: any[] } {
        let sql = `SELECT ${this.tableName}.* FROM ${this.tableName}`;
        const joins: string[] = [];

        if (this.eagerRelations?.length) {
            for (const relation of this.eagerRelations) {
                const foreignKey = `${relation}Id`;
                const relatedTable = relation;
                joins.push(`LEFT JOIN ${relatedTable} ON ${this.tableName}.${foreignKey} = ${relatedTable}.id`);
                sql = sql.replace(`${this.tableName}.*`, `${this.tableName}.*, ${relatedTable}.* AS ${relatedTable}__data`);
            }
        }

        if (joins.length) sql += ` ${joins.join(' ')}`;
        if (this.conditions.length) sql += ` WHERE ${this.conditions.join(' AND ')}`;
        if (this.orderClause) sql += ` ${this.orderClause}`;
        if (this.limitNumber !== undefined) sql += ` LIMIT ${this.limitNumber}`;

        return { sql, params: this.params };
    }
}

// Utility: turn flat rows into nested objects
function deserializeRows(rows: any[]): any[] {
    const resultMap = new Map<string, any>();

    for (const row of rows) {
        const root: any = {};
        const nested: Record<string, any> = {};

        for (const key in row) {
            if (!key.includes('__')) {
                root[key] = row[key];
            } else {
                const parts = key.split('__');
                let current = nested;
                parts.forEach((part, i) => {
                    if (i === parts.length - 1) {
                        current[part] = row[key];
                    } else {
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
        } else {
            mergeDeep(existing, nested); // handles array push for hasMany if needed
        }
    }

    return Array.from(resultMap.values());
}

function mergeDeep(target: any, source: any) {
    for (const key in source) {
        if (Array.isArray(source[key])) {
            target[key] = [...(target[key] || []), ...source[key]];
        } else if (typeof source[key] === 'object' && source[key] !== null) {
            target[key] ??= {};
            mergeDeep(target[key], source[key]);
        } else {
            target[key] = source[key];
        }
    }
}
