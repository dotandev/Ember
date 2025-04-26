import { Database } from "./database";

export class Transaction {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  async start(): Promise<void> {
    await this.db.execute('BEGIN TRANSACTION;');
  }

  async commit(): Promise<void> {
    await this.db.execute('COMMIT;');
  }

  async rollback(): Promise<void> {
    await this.db.execute('ROLLBACK;');
  }

  static async run(db: Database, fn: () => Promise<void>): Promise<void> {
    const transaction = new Transaction(db);
    try {
      await transaction.start();
      await fn();
      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }
}
