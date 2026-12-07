import type { SourceQuery } from '../core/property';

export interface SourceMetadata { id: string; name: string; organization: string; url: string }

/** Common contract for every public-data connector. Adding a source must not require touching the core. */
export interface GovernmentDataProvider<Result, SearchQuery = never> {
  validateConfiguration(): { ok: boolean; problems: string[] };
  checkAvailability(): Promise<{ available: boolean; checkedAt: string; detail?: string }>;
  /** Free-form search. Providers that cannot do it throw SourceError('not_implemented'). */
  search(query: SearchQuery): Promise<Result[]>;
  getByIdentifier(id: string): Promise<Result>;
  normalize(raw: unknown): Result;
  getSourceMetadata(): SourceMetadata;
  /** Date of the data itself when the service exposes it; null when it does not. */
  getLastUpdated(): Promise<string | null>;
  getLimitations(): string[];
}
export type { SourceQuery };
