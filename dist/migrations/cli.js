"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runMigrations = runMigrations;
const core_1 = require("../core");
async function runMigrations(db, migrations) {
    const manager = new core_1.MigrationManager(db);
    await manager.createMigrationsTable();
    for (const migration of migrations) {
        const alreadyRun = await manager.hasMigrationRun(migration.name);
        if (!alreadyRun) {
            await manager.runMigration(migration.name, migration.sql);
        }
    }
}
