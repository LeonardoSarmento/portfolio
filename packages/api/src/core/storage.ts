/**
 * The slice of an R2 bucket the API uses. Declared here so the API does not depend on the Worker
 * runtime types; the server passes the real `R2Bucket` binding, which satisfies it.
 */
export type ObjectStore = {
  put(key: string, body: ArrayBuffer, options: { httpMetadata: { contentType: string } }): Promise<unknown>;
  get(key: string): Promise<{ body: ReadableStream; size: number } | null>;
  delete(key: string): Promise<unknown>;
};
