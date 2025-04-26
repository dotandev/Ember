export interface DatabaseConfig {
    client: 'sqlite' | 'postgres' | 'mysql';
    connectionString: string;
    pool?: {
      min: number;
      max: number;
    };
  }
  
  export interface QueryResult<T = any> {
    rows: T[];
    rowCount: number;
  }
  