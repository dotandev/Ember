
export class Logger {
    static info(message: string) {
      console.info(`[INFO] ${message}`);
    }
  
    static success(message: string) {
      console.log(`[SUCCESS] ${message}`);
    }
  
    static error(message: string) {
      console.error(`[ERROR] ${message}`);
    }
  }
  