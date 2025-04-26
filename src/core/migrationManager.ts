import { Logger } from "../utils";
import { Database } from "./database";


export class MigrationManager {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  public async createMigrationsTable(): Promise<void> {
    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        run_on DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    Logger.info("Migrations table ensured.");
  }

  public async runMigration(name: string, sql: string): Promise<void> {
    await this.db.execute(sql);
    await this.db.execute(`INSERT INTO migrations (name) VALUES (?)`, [name]);
    Logger.success(`Migration ${name} executed.`);
  }

  public async hasMigrationRun(name: string): Promise<boolean> {
    const result = await this.db.query<{ count: number }>(
      `SELECT COUNT(*) as count FROM migrations WHERE name = ?`,
      [name]
    );
    return result.rows[0].count > 0;
  }
}
