
export class SqlString {
    static escape(value: any): string {
      if (typeof value === 'string') {
        return `'${value.replace(/'/g, "''")}'`;
      }
      if (value === null || value === undefined) {
        return 'NULL';
      }
      return String(value);
    }
  }
  