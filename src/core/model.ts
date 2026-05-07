import { EmberError } from "../utils";
import { Database } from "./database";
import { QueryBuilderV2 } from "./queryBuilder";


export abstract class Model {
  static tableName: string;
  static db: Database;

  static query<T>(): QueryBuilderV2<T> {
    if (!this.db) throw new EmberError("Database not initialized for model.");
    return new QueryBuilderV2<T>(this.tableName, this.db);
  }

  static async find<T>(id: number): Promise<T | null> {
    const results = await this.query<T>().where('id' as keyof T, '=', id as any).limit(1).get();
    return results[0] ?? null;
  }
}
