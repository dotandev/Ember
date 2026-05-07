import { Database } from "./database";

export class Transaction {
  private db: Database;
  private conn: any;

  constructor(db: Database) {
    this.db = db;
  }

  async start(): Promise<void> {
    this.conn = await this.db.getConnection();
    const startCmd = this.db.getClientType() === 'sqlite' ? 'BEGIN TRANSACTION;' : 'START TRANSACTION;';
    await this.db.execute(startCmd, [], this.conn);
  }

  async commit(): Promise<void> {
    try {
      await this.db.execute('COMMIT;', [], this.conn);
    } finally {
      await this.db.releaseConnection(this.conn);
    }
  }

  async rollback(): Promise<void> {
    try {
      await this.db.execute('ROLLBACK;', [], this.conn);
    } finally {
      await this.db.releaseConnection(this.conn);
    }
  }

  static async run(db: Database, fn: (conn: any) => Promise<void>): Promise<void> {
    const transaction = new Transaction(db);
    await transaction.start();
    try {
      await fn(transaction.conn);
      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  }
}
