"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MigrationManager = void 0;
const utils_1 = require("../utils");
class MigrationManager {
    db;
    constructor(db) {
        this.db = db;
    }
    async createMigrationsTable() {
        await this.db.execute(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        run_on DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
        utils_1.Logger.info("Migrations table ensured.");
    }
    async runMigration(name, sql) {
        await this.db.execute(sql);
        await this.db.execute(`INSERT INTO migrations (name) VALUES (?)`, [name]);
        utils_1.Logger.success(`Migration ${name} executed.`);
    }
    async hasMigrationRun(name) {
        const result = await this.db.query(`SELECT COUNT(*) as count FROM migrations WHERE name = ?`, [name]);
        return result.rows[0].count > 0;
    }
}
exports.MigrationManager = MigrationManager;
