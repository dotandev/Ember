
interface ColumnOptions {
    type: 'string' | 'number' | 'boolean' | 'date';
    primaryKey?: boolean;
    nullable?: boolean;
    unique?: boolean;
    default?: any;
  }
  
  export { ColumnOptions }