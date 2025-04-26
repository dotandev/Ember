import { EmberError } from "../utils";
import { ColumnOptions } from "./column";

export interface EntityOptions {
  tableName?: string;
}

export const EntitiesMetadata = new Map<Function, EntityOptions & { columns: Map<string, ColumnOptions> }>();

export function Entity(options: EntityOptions = {}) {
  return function (target: Function) {
    EntitiesMetadata.set(target, { ...options, columns: new Map() });
  };
}

export function Column(options: ColumnOptions) {
  return function (target: any, propertyKey: string) {
    const entity = EntitiesMetadata.get(target.constructor);
    if (!entity) {
      throw new EmberError(`Entity not defined for ${target.constructor.name}`);
    }
    entity.columns.set(propertyKey, options);
  };
}
