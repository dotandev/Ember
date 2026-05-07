"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SqlString = void 0;
class SqlString {
    static escape(value) {
        if (typeof value === 'string') {
            return `'${value.replace(/'/g, "''")}'`;
        }
        if (value === null || value === undefined) {
            return 'NULL';
        }
        return String(value);
    }
}
exports.SqlString = SqlString;
