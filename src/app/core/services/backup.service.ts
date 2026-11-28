import { inject, Injectable } from '@angular/core';
import { saveAs } from 'file-saver';
import { BackupValidationResult } from '../models';
import { LocalStorageService } from '../storage/local-storage.service';
import { validateBackupJson } from '../storage/storage-validator';
import { todayLocalDate } from '../utils/date.utils';

@Injectable({ providedIn: 'root' })
export class BackupService {
  private readonly storage = inject(LocalStorageService);

  exportBackupJson(): void {
    const envelope = this.storage.envelope();
    const json = JSON.stringify(envelope, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    saveAs(blob, `skillforge-backup-${todayLocalDate()}.json`);
  }

  validateBackup(jsonText: string): BackupValidationResult {
    return validateBackupJson(jsonText);
  }

  applyValidatedBackup(validation: BackupValidationResult): boolean {
    if (!validation.valid || !validation.parsedEnvelope) {
      return false;
    }
    return this.storage.replaceWorkspace(validation.parsedEnvelope);
  }
}
