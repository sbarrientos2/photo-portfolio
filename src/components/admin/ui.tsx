'use client';

import { toast } from 'sonner';

export const inputClass =
  'w-full border border-rule bg-paper px-3 py-2 text-[0.95rem] outline-none transition-colors placeholder:text-ink-3 focus:border-ink-2';

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.12em] text-ink-3">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-ink-3">{hint}</span>}
    </label>
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
};

export function Button({ variant = 'secondary', size = 'md', className = '', ...props }: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40';
  const sizes = { sm: 'px-2.5 py-1 text-xs', md: 'px-4 py-2 text-sm' };
  const variants = {
    primary: 'bg-ink text-paper hover:bg-ink-2',
    secondary: 'border border-rule bg-paper text-ink hover:border-ink-3',
    ghost: 'text-ink-2 hover:bg-paper-3 hover:text-ink',
    danger: 'text-accent-deep hover:bg-accent/10',
  };
  return <button type="button" className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props} />;
}

export function Panel({ title, actions, children }: { title?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="border border-rule bg-paper">
      {(title || actions) && (
        <div className="flex items-center justify-between gap-4 border-b border-rule px-5 py-3">
          {title && <h2 className="text-sm font-medium">{title}</h2>}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

/** Asks for confirmation in a toast instead of a blocking browser dialog. */
export function confirmToast(message: string, detail: string, label: string, onConfirm: () => void) {
  toast.warning(message, {
    description: detail,
    duration: 10000,
    action: { label, onClick: onConfirm },
    cancel: { label: 'Cancel', onClick: () => {} },
  });
}

export async function run<T>(promise: Promise<T>, messages: { loading: string; success: string; error?: string }) {
  const id = toast.loading(messages.loading);
  try {
    const result = await promise;
    toast.success(messages.success, { id });
    return result;
  } catch (e) {
    toast.error(messages.error ?? (e instanceof Error ? e.message : 'Something went wrong'), { id });
    throw e;
  }
}
