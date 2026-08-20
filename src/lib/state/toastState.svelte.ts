export type ToastKind = 'success' | 'error';

export interface Toast {
	id: number;
	kind: ToastKind;
	message: string;
}

const DEFAULT_DURATION_MS = 5000;

class ToastState {
	toasts = $state<Toast[]>([]);
	#nextId = 0;

	push(kind: ToastKind, message: string, durationMs = DEFAULT_DURATION_MS): number {
		const id = this.#nextId++;
		this.toasts = [...this.toasts, { id, kind, message }];
		setTimeout(() => this.dismiss(id), durationMs);
		return id;
	}

	success(message: string, durationMs?: number): number {
		return this.push('success', message, durationMs);
	}

	error(message: string, durationMs?: number): number {
		return this.push('error', message, durationMs);
	}

	dismiss(id: number) {
		this.toasts = this.toasts.filter((toast) => toast.id !== id);
	}
}

export const toastState = new ToastState();
