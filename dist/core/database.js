"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Database = void 0;
// src/core/Database.ts
const sqlite_1 = require("sqlite");
const sqlite3_1 = __importDefault(require("sqlite3"));
// @ts-ignore
const pg_1 = require("pg");
// @ts-ignore
const mysql2_1 = __importDefault(require("mysql2"));
const utils_1 = require("../utils");
class Database {
    client;
    connectionString;
    connection;
    constructor(config) {
        this.client = config.client;
        this.connectionString = config.connectionString;
    }
    async connect() {
        switch (this.client) {
            case "sqlite":
                this.connection = await (0, sqlite_1.open)({
                    filename: this.connectionString,
                    driver: sqlite3_1.default.Database,
                });
                break;
            case "postgres":
                this.connection = new pg_1.Pool({ connectionString: this.connectionString });
                break;
            case "mysql":
                this.connection = mysql2_1.default.createPool(this.connectionString).promise();
                break;
            default:
                throw new utils_1.EmberError(`Unsupported database client: ${this.client}`);
        }
    }
    async getConnection() {
        if (!this.connection)
            throw new utils_1.EmberError("Database not connected.");
        switch (this.client) {
            case "sqlite":
                return this.connection; // SQLite is already a single connection in this wrapper
            case "postgres":
                return await this.connection.connect();
            case "mysql":
                return await this.connection.getConnection();
        }
    }
    async releaseConnection(conn) {
        if (this.client === "postgres") {
            conn.release();
        }
        else if (this.client === "mysql") {
            conn.release();
        }
    }
    async execute(sql, params = [], conn = this.connection) {
        switch (this.client) {
            case "sqlite":
                return conn.run(sql, params);
            case "postgres":
                return conn.query(sql, params);
            case "mysql":
                const [rows] = await conn.execute(sql, params);
                return rows;
        }
    }
    async query(sql, params = [], conn = this.connection) {
        switch (this.client) {
            case "sqlite":
                const rowsSqlite = await conn.all(sql, params);
                return { rows: rowsSqlite, rowCount: rowsSqlite.length };
            case "postgres":
                const resultPg = await conn.query(sql, params);
                return { rows: resultPg.rows, rowCount: resultPg.rowCount };
            case "mysql":
                const [rowsMysql] = await conn.execute(sql, params);
                return { rows: rowsMysql, rowCount: rowsMysql.length };
        }
    }
    async close() {
        if (!this.connection)
            return;
        switch (this.client) {
            case "sqlite":
                await this.connection.close();
                break;
            case "postgres":
                await this.connection.end();
                break;
            case "mysql":
                await this.connection.end();
                break;
        }
    }
    getClientType() {
        return this.client;
    }
}
exports.Database = Database;
