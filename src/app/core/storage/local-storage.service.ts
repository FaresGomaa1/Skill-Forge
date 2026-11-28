import { computed, Injectable, signal } from '@angular/core';
import {
  SkillForgeData,
  SkillForgeStorageEnvelope,
  StorageUsageStats,
} from '../models';
import {
  CORRUPT_BACKUP_KEY,
  createEmptyEnvelope,
  createSampleWorkspaceEnvelope,
  CURRENT_SCHEMA_VERSION,
  STORAGE_KEY,
} from './default-workspace';
import { enforceReferentialIntegrity, migrateEnvelope } from './storage-validator';

@Injectable({ providedIn: 'root' })
export class LocalStorageService {
  private readonly _envelope = signal<SkillForgeStorageEnvelope>(this.loadInitialEnvelope());
  private readonly _storageError = signal<string | null>(null);
  private readonly _corruptRecoveryNotice = signal<boolean>(false);

  readonly envelope = this._envelope.asReadonly();
  readonly data = computed<SkillForgeData>(() => this._envelope().data);
  readonly settings = computed(() => this._envelope().data.settings);
  readonly storageError = this._storageError.asReadonly();
  readonly corruptRecoveryNotice = this._corruptRecoveryNotice.asReadonly();

  readonly usageStats = computed<StorageUsageStats>(() => {
    const env = this._envelope();
    const serialized = JSON.stringify(env);
    const bytesUsed = new Blob([serialized]).size;
    const estimatedQuotaBytes = 5 * 1024 * 1024; // ~5MB typical browser localStorage limit
    return {
      bytesUsed,
      kbUsed: Math.round((bytesUsed / 1024) * 10) / 10,
      estimatedQuotaBytes,
      usagePercentage: Math.min(100, Math.round((bytesUsed / estimatedQuotaBytes) * 1000) / 10),
      lastUpdatedAt: env.lastUpdatedAt,
      schemaVersion: env.schemaVersion,
    };
  });

  private loadInitialEnvelope(): SkillForgeStorageEnvelope {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return createEmptyEnvelope();
      }
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createEmptyEnvelope();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        return fresh;
      }

      const parsed: unknown = JSON.parse(raw);
      const migrated = migrateEnvelope(parsed);
      // Persist migrated schema if version changed
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        (parsed as Record<string, unknown>)['schemaVersion'] !== migrated.schemaVersion
      ) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      }
      return migrated;
    } catch (err) {
      // Preserve raw corrupt payload before initializing clean state so data is never silently lost
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          window.localStorage.setItem(CORRUPT_BACKUP_KEY, raw);
        }
      } catch {
        // Ignore secondary backup error
      }
      this._corruptRecoveryNotice.set(true);
      this._storageError.set(
        err instanceof Error
          ? `Recovered from unreadable localStorage data: ${err.message}`
          : 'Recovered from unreadable localStorage data.'
      );
      return createEmptyEnvelope();
    }
  }

  /**
   * Atomically transforms workspace data, enforces referential integrity, and persists to localStorage.
   * Returns true if persistence succeeded, false on quota or serialization error.
   */
  updateData(mutator: (current: SkillForgeData) => SkillForgeData): boolean {
    try {
      const currentEnv = this._envelope();
      const nextRawData = mutator(currentEnv.data);
      const nextCleanData = enforceReferentialIntegrity(nextRawData);
      const nextEnv: SkillForgeStorageEnvelope = {
        appName: 'SkillForge',
        schemaVersion: CURRENT_SCHEMA_VERSION,
        lastUpdatedAt: new Date().toISOString(),
        data: nextCleanData,
      };
      const serialized = JSON.stringify(nextEnv);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      this._envelope.set(nextEnv);
      this._storageError.set(null);
      return true;
    } catch (err) {
      const message =
        err instanceof DOMException && err.name === 'QuotaExceededError'
          ? 'Browser localStorage quota exceeded. Export a JSON backup and remove unused records.'
          : err instanceof Error
            ? `Storage write failed: ${err.message}`
            : 'Unable to save data to browser localStorage.';
      this._storageError.set(message);
      return false;
    }
  }

  replaceWorkspace(envelope: SkillForgeStorageEnvelope): boolean {
    try {
      const validated = migrateEnvelope(envelope);
      const serialized = JSON.stringify(validated);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      this._envelope.set(validated);
      this._storageError.set(null);
      return true;
    } catch (err) {
      this._storageError.set(
        err instanceof Error ? `Failed to apply workspace: ${err.message}` : 'Failed to apply workspace.'
      );
      return false;
    }
  }

  loadSampleWorkspace(): boolean {
    return this.replaceWorkspace(createSampleWorkspaceEnvelope());
  }

  resetWorkspace(): boolean {
    return this.replaceWorkspace(createEmptyEnvelope());
  }

  clearError(): void {
    this._storageError.set(null);
  }

  dismissCorruptNotice(): void {
    this._corruptRecoveryNotice.set(false);
  }

  getCorruptBackupRaw(): string | null {
    try {
      return window.localStorage.getItem(CORRUPT_BACKUP_KEY);
    } catch {
      return null;
    }
  }
}
