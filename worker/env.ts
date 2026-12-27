export interface Files {
  get(key: string, type: 'stream'): Promise<ReadableStream | null>;
  put(key: string, value: ArrayBuffer, options?: { metadata?: { at: number } }): Promise<void>;
  delete(key: string): Promise<void>;
  list(options: {
    prefix: string;
    cursor?: string;
  }): Promise<{ keys: { name: string; metadata?: unknown }[]; list_complete: boolean; cursor?: string }>;
}

interface Limit {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface Env {
  SUPABASE_URL: string;
  SUPABASE_KEY: string;
  /** Secret. Used only to manage sign-in accounts and for the daily clean-up. */
  SUPABASE_SECRET_KEY: string;
  FILES: Files;
  /** Tries from one address, and from one address for one name. */
  SIGN_IN_LIMIT?: Limit;
  /** Tries for one name from everywhere. */
  NAME_LIMIT?: Limit;
}

export class Fail extends Error {
  status: number;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
  }
}
