'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { site } from '@/config/site';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await signIn('credentials', { password, redirect: false });
    setLoading(false);
    if (result?.error) {
      setError('That password didn’t work.');
    } else {
      router.push('/admin');
      router.refresh();
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <form onSubmit={handleSubmit} className="w-full max-w-sm">
        <p className="eyebrow text-ink-3">Studio</p>
        <h1 className="display mt-3 text-5xl">{site.name}</h1>
        <label htmlFor="password" className="mt-12 block text-sm text-ink-2">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoFocus
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-2 w-full border-b border-ink/40 bg-transparent py-2 text-lg outline-none focus:border-ink"
          required
        />
        {error && (
          <p role="alert" className="mt-3 text-sm text-accent-deep">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="eyebrow mt-10 w-full bg-ink py-4 text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
