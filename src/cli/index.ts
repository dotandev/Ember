#!/usr/bin/env node
import { Command } from 'commander';
import fs from 'fs';
import path from 'path';
const program = new Command();

program
  .name('ember')
  .description('Ember ORM CLI tool')
  .version('1.0.0');

program.command('init')
  .description('Initialize Ember project structure')
  .action(() => {
    const dirs = ['src/models', 'src/migrations', 'src/config'];
    dirs.forEach(dir => {
      const fullPath = path.resolve(process.cwd(), dir);
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
        console.log(`✅ Created ${dir}`);
      }
    });
  });

program.command('make:model <name>')
  .description('Generate a new model file')
  .action((name) => {
    const content = `import { Model } from "../core/model";
import { Entity, Column } from "../schema/entity";

@Entity({ tableName: "${name.toLowerCase()}s" })
export class ${name} extends Model {
  @Column({ type: 'number', primaryKey: true })
  id!: number;

  @Column({ type: 'string' })
  name!: string;
}
`;
    const dir = path.resolve(process.cwd(), 'src/models');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const filePath = path.join(dir, `${name}.ts`);
    fs.writeFileSync(filePath, content);
    console.log(`🚀 Model ${name} generated at ${filePath}`);
  });

program.command('make:migration <name>')
  .description('Generate a new migration file')
  .action((name) => {
    const timestamp = Date.now();
    const fileName = `${timestamp}_${name}.ts`;
    const content = `import { Blueprint } from "../schema/blueprint";

export const up = async (schema: any) => {
  // Example usage:
  // await schema.createTable('${name.toLowerCase()}s', (table: Blueprint) => {
  //   table.id();
  //   table.string('name');
  //   table.timestamps();
  // });
};

export const down = async (schema: any) => {
  // await schema.dropTable('${name.toLowerCase()}s');
};
`;
    const dir = path.resolve(process.cwd(), 'src/migrations');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const filePath = path.join(dir, fileName);
    fs.writeFileSync(filePath, content);
    console.log(`📅 Migration ${fileName} generated.`);
  });

program.parse();
