import fs from 'fs';
import path from 'path';

export function generateModel(modelName: string) {
  const content = `import { Entity, Column } from "../schema/Entity";

@Entity({ tableName: "${modelName.toLowerCase()}s" })
export class ${modelName} {
  @Column({ type: 'number', primaryKey: true })
  id!: number;

  @Column({ type: 'string' })
  name!: string;
}
`;

  const dir = path.resolve(__dirname, '../models');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir);
  }
  const filePath = path.join(dir, `${modelName}.ts`);
  fs.writeFileSync(filePath, content);
  console.log(`Model ${modelName} generated at ${filePath}`);
}
