import { ColumnOptions } from "./column";

export class Blueprint {
  private tableName: string;
  private columns: Array<{ name: string; options: ColumnOptions }> = [];

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  public id(name: string = 'id'): this {
    this.columns.push({
      name,
      options: { type: 'number', primaryKey: true }
    });
    return this;
  }

  public string(name: string, length: number = 255): this {
    this.columns.push({
      name,
      options: { type: 'string' }
    });
    return this;
  }

  public number(name: string): this {
    this.columns.push({
      name,
      options: { type: 'number' }
    });
    return this;
  }

  public boolean(name: string): this {
    this.columns.push({
      name,
      options: { type: 'boolean' }
    });
    return this;
  }

  public date(name: string): this {
    this.columns.push({
      name,
      options: { type: 'date' }
    });
    return this;
  }

  public timestamps(): this {
    this.date('created_at');
    this.date('updated_at');
    return this;
  }

  public toSql(client: 'sqlite' | 'postgres' | 'mysql'): string {
    const columnDefs = this.columns.map(col => {
      let sql = `${col.name} ${this.getSqlType(col.options.type, client)}`;
      
      if (col.options.primaryKey) {
        if (client === 'sqlite') sql += ' PRIMARY KEY AUTOINCREMENT';
        else if (client === 'postgres') sql = `${col.name} SERIAL PRIMARY KEY`;
        else if (client === 'mysql') sql += ' PRIMARY KEY AUTO_INCREMENT';
      }

      if (col.options.nullable === false) sql += ' NOT NULL';
      if (col.options.unique) sql += ' UNIQUE';
      if (col.options.default !== undefined) sql += ` DEFAULT ${col.options.default}`;

      return sql;
    });

    return `CREATE TABLE ${this.tableName} (\n  ${columnDefs.join(',\n  ')}\n);`;
  }

  private getSqlType(type: ColumnOptions['type'], client: string): string {
    switch (type) {
      case 'string': return 'VARCHAR(255)';
      case 'number': return client === 'postgres' ? 'INTEGER' : 'INT';
      case 'boolean': return client === 'sqlite' ? 'INTEGER' : 'BOOLEAN';
      case 'date': return client === 'sqlite' ? 'TEXT' : 'TIMESTAMP';
      default: return 'TEXT';
    }
  }
}
