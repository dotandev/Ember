// src/core/Database.ts
import { open, Database as SQLiteDatabaseDriver } from "sqlite";
import sqlite3 from "sqlite3";
import { Pool as PgPool } from "pg";
import mysql from "mysql2";
import { DatabaseConfig, QueryResult } from "../types";
import { EmberError } from "../utils";

export type Client = "sqlite" | "postgres" | "mysql";

export class Database {
  private client: Client;
  private connectionString: string;
  private connection: any;

  constructor(config: DatabaseConfig) {
    this.client = config.client;
    this.connectionString = config.connectionString;
  }

  public async connect(): Promise<void> {
    switch (this.client) {
      case "sqlite":
        this.connection = await open({
          filename: this.connectionString,
          driver: sqlite3.Database,
        });
        break;
      case "postgres":
        this.connection = new PgPool({ connectionString: this.connectionString });
        break;
      case "mysql":
        this.connection = await mysql.createPool({ uri: this.connectionString });
        break;
      default:
        throw new EmberError(`Unsupported database client: ${this.client}`);
    }
  }

  public async execute(sql: string, params: any[] = []): Promise<any> {
    switch (this.client) {
      case "sqlite":
        return this.connection.run(sql, params);
      case "postgres":
        return this.connection.query(sql, params);
      case "mysql":
        const [rows] = await this.connection.execute(sql, params);
        return rows;
    }
  }

  public async query<T = any>(sql: string, params: any[] = []): Promise<QueryResult<T>> {
    switch (this.client) {
      case "sqlite":
        const rowsSqlite = await this.connection.all<T[]>(sql, params);
        return { rows: rowsSqlite, rowCount: rowsSqlite.length };
      case "postgres":
        const resultPg = await this.connection.query(sql, params);
        return { rows: resultPg.rows, rowCount: resultPg.rowCount };
      case "mysql":
        const [rowsMysql] = await this.connection.execute(sql, params);
        return { rows: rowsMysql as T[], rowCount: (rowsMysql as T[]).length };
    }
  }

  public async close(): Promise<void> {
    if (!this.connection) return;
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
}
