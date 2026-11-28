import { Injectable, signal } from '@angular/core';
import Swal from 'sweetalert2';
import { ToastNotification } from '../models';
import { generateId } from '../utils/date.utils';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly _toasts = signal<ToastNotification[]>([]);
  readonly toasts = this._toasts.asReadonly();

  show(type: ToastNotification['type'], title: string, message = ''): void {
    const id = generateId('toast');
    const toast: ToastNotification = {
      id,
      type,
      title,
      message,
      createdAt: Date.now(),
    };
    this._toasts.update((list) => [...list.slice(-3), toast]);
    setTimeout(() => this.dismiss(id), 4500);
  }

  success(title: string, message = ''): void {
    this.show('success', title, message);
  }

  error(title: string, message = ''): void {
    this.show('error', title, message);
  }

  warning(title: string, message = ''): void {
    this.show('warning', title, message);
  }

  info(title: string, message = ''): void {
    this.show('info', title, message);
  }

  dismiss(id: string): void {
    this._toasts.update((list) => list.filter((t) => t.id !== id));
  }

  async confirm(options: {
    title: string;
    text: string;
    confirmText?: string;
    cancelText?: string;
    destructive?: boolean;
  }): Promise<boolean> {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const result = await Swal.fire({
      title: options.title,
      text: options.text,
      icon: options.destructive ? 'warning' : 'question',
      showCancelButton: true,
      confirmButtonText: options.confirmText ?? 'Confirm',
      cancelButtonText: options.cancelText ?? 'Cancel',
      confirmButtonColor: options.destructive ? '#b91c1c' : '#1d4ed8',
      background: isDark ? '#111827' : '#ffffff',
      color: isDark ? '#f1f5f9' : '#0f172a',
      reverseButtons: true,
    });
    return result.isConfirmed;
  }
}
