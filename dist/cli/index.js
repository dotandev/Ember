#!/usr/bin/env node
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const program = new commander_1.Command();
program
    .name('ember')
    .description('Ember ORM CLI tool')
    .version('1.0.0');
program.command('init')
    .description('Initialize Ember project structure')
    .action(() => {
    const dirs = ['src/models', 'src/migrations', 'src/config'];
    dirs.forEach(dir => {
        const fullPath = path_1.default.resolve(process.cwd(), dir);
        if (!fs_1.default.existsSync(fullPath)) {
            fs_1.default.mkdirSync(fullPath, { recursive: true });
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
    const dir = path_1.default.resolve(process.cwd(), 'src/models');
    if (!fs_1.default.existsSync(dir))
        fs_1.default.mkdirSync(dir, { recursive: true });
    const filePath = path_1.default.join(dir, `${name}.ts`);
    fs_1.default.writeFileSync(filePath, content);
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
    const dir = path_1.default.resolve(process.cwd(), 'src/migrations');
    if (!fs_1.default.existsSync(dir))
        fs_1.default.mkdirSync(dir, { recursive: true });
    const filePath = path_1.default.join(dir, fileName);
    fs_1.default.writeFileSync(filePath, content);
    console.log(`📅 Migration ${fileName} generated.`);
});
program.parse();
