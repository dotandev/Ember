import { Database, MigrationManager } from "../core";


export async function runMigrations(db: Database, migrations: { name: string, sql: string }[]) {
  const manager = new MigrationManager(db);
  await manager.createMigrationsTable();

  for (const migration of migrations) {
    const alreadyRun = await manager.hasMigrationRun(migration.name);
    if (!alreadyRun) {
      await manager.runMigration(migration.name, migration.sql);
    }
  }
}
