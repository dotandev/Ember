// src/core/Database.ts
import { open, Database as SQLiteDatabaseDriver } from "sqlite";
import sqlite3 from "sqlite3";
// @ts-ignore
import { Pool as PgPool } from "pg";
// @ts-ignore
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
        this.connection = mysql.createPool(this.connectionString).promise();
        break;
      default:
        throw new EmberError(`Unsupported database client: ${this.client}`);
    }
  }

  public async getConnection(): Promise<any> {
    if (!this.connection) throw new EmberError("Database not connected.");
    switch (this.client) {
      case "sqlite":
        return this.connection; // SQLite is already a single connection in this wrapper
      case "postgres":
        return await this.connection.connect();
      case "mysql":
        return await this.connection.getConnection();
    }
  }

  public async releaseConnection(conn: any): Promise<void> {
    if (this.client === "postgres") {
      conn.release();
    } else if (this.client === "mysql") {
      conn.release();
    }
  }

  public async execute(sql: string, params: any[] = [], conn: any = this.connection): Promise<any> {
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

  public async query<T = any>(sql: string, params: any[] = [], conn: any = this.connection): Promise<QueryResult<T>> {
    switch (this.client) {
      case "sqlite":
        const rowsSqlite = await (conn as any).all(sql, params) as T[];
        return { rows: rowsSqlite, rowCount: rowsSqlite.length };
      case "postgres":
        const resultPg = await conn.query(sql, params);
        return { rows: resultPg.rows, rowCount: resultPg.rowCount };
      case "mysql":
        const [rowsMysql] = await conn.execute(sql, params);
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

  public getClientType(): Client {
    return this.client;
  }
}
