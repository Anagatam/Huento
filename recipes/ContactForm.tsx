'use client';

import { useState, type FormEvent } from 'react';

export interface ContactFormProps {
  /** Real server endpoint or Server Action adapter. Never pretend success on failure. */
  onSubmitPayload: (payload: { name: string; email: string; message: string }) => Promise<void>;
  submitLabel?: string;
}

type Status = 'idle' | 'submitting' | 'success' | 'error';

export function ContactForm({ onSubmitPayload, submitLabel = 'Send message' }: ContactFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [feedback, setFeedback] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || message.trim().length < 10) {
      setStatus('error');
      setFeedback('Enter your name, a valid email address, and at least 10 characters.');
      return;
    }
    setStatus('submitting');
    setFeedback('');
    try {
      await onSubmitPayload({ name: name.trim(), email: email.trim(), message: message.trim() });
      setStatus('success');
      setFeedback('Message sent. We will reply using the email address you provided.');
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setStatus('error');
      setFeedback(err instanceof Error ? err.message : 'Sending failed. Your message is still here — please try again.');
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex max-w-xl flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="cf-name" className="text-sm font-medium text-fg">Name</label>
        <input
          id="cf-name"
          name="name"
          type="text"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="min-h-11 rounded-md border border-border bg-surface px-3 text-base text-fg"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="cf-email" className="text-sm font-medium text-fg">Email</label>
        <input
          id="cf-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-11 rounded-md border border-border bg-surface px-3 text-base text-fg"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="cf-message" className="text-sm font-medium text-fg">Message</label>
        <textarea
          id="cf-message"
          name="message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="rounded-md border border-border bg-surface px-3 py-2 text-base text-fg"
        />
      </div>

      {/* Add Cloudflare Turnstile or server rate-limit token slot here for public deployments */}

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="inline-flex min-h-11 w-fit items-center justify-center rounded-md bg-accent px-5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-60"
      >
        {status === 'submitting' ? 'Sending...' : submitLabel}
      </button>

      <div aria-live="polite" className="min-h-6 text-sm text-muted">
        {feedback}
      </div>
    </form>
  );
}
