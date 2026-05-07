"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Transaction = void 0;
class Transaction {
    db;
    conn;
    constructor(db) {
        this.db = db;
    }
    async start() {
        this.conn = await this.db.getConnection();
        const startCmd = this.db.getClientType() === 'sqlite' ? 'BEGIN TRANSACTION;' : 'START TRANSACTION;';
        await this.db.execute(startCmd, [], this.conn);
    }
    async commit() {
        try {
            await this.db.execute('COMMIT;', [], this.conn);
        }
        finally {
            await this.db.releaseConnection(this.conn);
        }
    }
    async rollback() {
        try {
            await this.db.execute('ROLLBACK;', [], this.conn);
        }
        finally {
            await this.db.releaseConnection(this.conn);
        }
    }
    static async run(db, fn) {
        const transaction = new Transaction(db);
        await transaction.start();
        try {
            await fn(transaction.conn);
            await transaction.commit();
        }
        catch (err) {
            await transaction.rollback();
            throw err;
        }
    }
}
exports.Transaction = Transaction;
