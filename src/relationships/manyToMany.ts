import { QueryBuilderV2 } from "../core";

export function manyToMany<Parent, Related>(
    relatedModel: { new (): Related }, 
    pivotTable: string, 
    pivotLocalKey: string, 
    pivotForeignKey: string, 
    localKey: keyof Parent = "id" as keyof Parent,
    relatedKey: keyof Related = "id" as keyof Related
) {
  return async function (parentInstance: Parent, db: any): Promise<Related[]> {
    const relatedTable = (relatedModel as any).tableName;
    if (!relatedTable) throw new Error("Related model table name not defined");
    
    const query = new QueryBuilderV2<Related>(relatedTable, db);
    const results = await query
        .join(pivotTable, `${pivotTable}.${pivotForeignKey}`, '=', `${relatedTable}.${String(relatedKey)}`)
        .where(`${pivotTable}.${pivotLocalKey}` as any, '=', (parentInstance as any)[localKey])
        .get();
    return results;
  };
}
