import { DatabaseConfig } from "../types";
import { EmberError } from "../utils";

export function validateConfig(config: Partial<DatabaseConfig>): DatabaseConfig {
  if (!config.client || !config.connectionString) {
    throw new EmberError('Invalid Ember configuration.');
  }

  return {
    client: config.client,
    connectionString: config.connectionString,
    pool: config.pool ?? { min: 1, max: 5 },
  };
}
