import { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function AuthScreen() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('sending');
    setError('');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      setStatus('error');
      setError(error.message);
    } else {
      setStatus('sent');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-modal p-6">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-2xl">✅</span>
          <h1 className="text-xl font-bold text-gray-800">TaskFlow</h1>
        </div>
        <p className="text-sm text-gray-500 mb-5">
          Sign in to sync your tasks across all your devices.
        </p>

        {status === 'sent' ? (
          <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
            <p className="font-medium mb-1">Check your inbox</p>
            <p className="text-green-600">
              We sent a sign-in link to <span className="font-medium">{email}</span>.
              Click it to continue.
            </p>
            <button
              onClick={() => { setStatus('idle'); setEmail(''); }}
              className="mt-3 text-xs text-green-700 underline"
            >Use a different email</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Email
              </label>
              <input
                type="email"
                autoFocus
                value={email}
                onChange={e => { setEmail(e.target.value); setError(''); }}
                placeholder="you@example.com"
                required
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition"
              />
            </div>

            {error && <p className="text-xs text-red-500">{error}</p>}

            <button
              type="submit"
              disabled={status === 'sending'}
              className="w-full bg-blue-500 text-white font-medium text-sm rounded-lg py-2.5 hover:bg-blue-600 transition disabled:opacity-60"
            >
              {status === 'sending' ? 'Sending…' : 'Send magic link'}
            </button>

            <p className="text-xs text-gray-400 text-center pt-1">
              No password needed — we'll email you a one-click link.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
