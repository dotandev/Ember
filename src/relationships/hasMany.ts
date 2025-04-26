import { QueryBuilderV2 } from "../core";

export function hasMany<Parent, Related>(relatedModel: { new (): Related }, foreignKey: keyof Related, localKey: keyof Parent = "id" as keyof Parent) {
  return async function (parentInstance: Parent, db: any): Promise<Related[]> {
    const relatedTable = (relatedModel as any).tableName;
    const query = new QueryBuilderV2<Related>(relatedTable, db);
    const results = await query.where(foreignKey, '=', (parentInstance as any)[localKey]).get();
    return results;
  };
}
