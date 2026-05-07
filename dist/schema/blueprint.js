"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Blueprint = void 0;
class Blueprint {
    tableName;
    columns = [];
    constructor(tableName) {
        this.tableName = tableName;
    }
    id(name = 'id') {
        this.columns.push({
            name,
            options: { type: 'number', primaryKey: true }
        });
        return this;
    }
    string(name, length = 255) {
        this.columns.push({
            name,
            options: { type: 'string' }
        });
        return this;
    }
    number(name) {
        this.columns.push({
            name,
            options: { type: 'number' }
        });
        return this;
    }
    boolean(name) {
        this.columns.push({
            name,
            options: { type: 'boolean' }
        });
        return this;
    }
    date(name) {
        this.columns.push({
            name,
            options: { type: 'date' }
        });
        return this;
    }
    timestamps() {
        this.date('created_at');
        this.date('updated_at');
        return this;
    }
    toSql(client) {
        const columnDefs = this.columns.map(col => {
            let sql = `${col.name} ${this.getSqlType(col.options.type, client)}`;
            if (col.options.primaryKey) {
                if (client === 'sqlite')
                    sql += ' PRIMARY KEY AUTOINCREMENT';
                else if (client === 'postgres')
                    sql = `${col.name} SERIAL PRIMARY KEY`;
                else if (client === 'mysql')
                    sql += ' PRIMARY KEY AUTO_INCREMENT';
            }
            if (col.options.nullable === false)
                sql += ' NOT NULL';
            if (col.options.unique)
                sql += ' UNIQUE';
            if (col.options.default !== undefined)
                sql += ` DEFAULT ${col.options.default}`;
            return sql;
        });
        return `CREATE TABLE ${this.tableName} (\n  ${columnDefs.join(',\n  ')}\n);`;
    }
    getSqlType(type, client) {
        switch (type) {
            case 'string': return 'VARCHAR(255)';
            case 'number': return client === 'postgres' ? 'INTEGER' : 'INT';
            case 'boolean': return client === 'sqlite' ? 'INTEGER' : 'BOOLEAN';
            case 'date': return client === 'sqlite' ? 'TEXT' : 'TIMESTAMP';
            default: return 'TEXT';
        }
    }
}
exports.Blueprint = Blueprint;
