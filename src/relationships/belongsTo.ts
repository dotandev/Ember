import { QueryBuilderV2 } from "../core";

export function belongsTo<Parent, Related>(relatedModel: { new (): Related }, foreignKey: keyof Parent, localKey: keyof Related = "id" as keyof Related) {
  return async function (parentInstance: Parent, db: any): Promise<Related | null> {
    const relatedTable = (relatedModel as any).tableName;
    if (!relatedTable) throw new Error("Related model table name not defined");
    
    const query = new QueryBuilderV2<Related>(relatedTable, db);
    const results = await query.where(localKey, '=', (parentInstance as any)[foreignKey]).limit(1).get();
    return results[0] ?? null;
  };
}
