import { ColumnOptions } from "../schema";

export interface SchemaDefinition {
  columns: Record<string, ColumnOptions>;
}
