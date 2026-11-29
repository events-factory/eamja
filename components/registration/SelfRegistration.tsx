'use client';

import { useCallback, useEffect, useState } from 'react';
import SiteHeader from '@/components/SiteHeader';
import DelegateForm from '@/components/registration/DelegateForm';
import {
  buildDelegateForm,
  messageList,
  smartEventJson,
  smartEventPost,
  type FormInputGroup,
  type FormValues,
} from '@/lib/registration';
import type { SelfRegistrationCategory } from '@/lib/selfRegistration';

type FormState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; groups: FormInputGroup[] };

interface SelfRegistrationProps {
  categories: SelfRegistrationCategory[];
  initiallyOpen: boolean;
  // ISO string; Dates do not cross the server/client boundary as-is.
  deadline: string;
  eyebrow: string;
  title: string;
  intro: string;
  closedTitle: string;
  closedMessage: string;
  successTitle: string;
  successMessage: string;
}

// A free SmartEvent category registration with a deadline. With more than one
// category, the visitor picks theirs before the form opens.
export default function SelfRegistration({
  categories,
  initiallyOpen,
  deadline,
  eyebrow,
  title,
  intro,
  closedTitle,
  closedMessage,
  successTitle,
  successMessage,
}: SelfRegistrationProps) {
  const [open, setOpen] = useState(initiallyOpen);
  const [category, setCategory] = useState<SelfRegistrationCategory | null>(
    categories.length === 1 ? categories[0] : null,
  );
  const [form, setForm] = useState<FormState>({ kind: 'idle' });
  const [submitting, setSubmitting] = useState(false);
  const [registrationNumber, setRegistrationNumber] = useState<
    string | null
  >(null);

  // A tab left open past the deadline closes too.
  useEffect(() => {
    if (!open) return;
    const ms = new Date(deadline).getTime() - Date.now();
    if (ms <= 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
      return;
    }
    // setTimeout overflows past ~24.8 days.
    const timer = setTimeout(() => setOpen(false), Math.min(ms, 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [open, deadline]);

  const load = useCallback(async (categoryId: number) => {
    setForm({ kind: 'loading' });
    try {
      const res = await smartEventJson<{ data?: FormInputGroup[] }>(
        '/Display-Categories-Form-Inputs',
        {
          category: categoryId,
          attendence: 'PHYSICAL',
          operation: 'get-form-inputs',
        },
      );
      if (!Array.isArray(res.data) || res.data.length === 0) {
        setForm({ kind: 'error' });
        return;
      }
      setForm({ kind: 'ready', groups: res.data });
    } catch {
      setForm({ kind: 'error' });
    }
  }, []);

  useEffect(() => {
    if (!open || !category) return;
    // Fetch the chosen category's form.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(category.id);
  }, [open, category, load]);

  async function handleSubmit(values: FormValues): Promise<string[] | void> {
    if (form.kind !== 'ready' || !category) return;
    if (Date.now() >= new Date(deadline).getTime()) {
      setOpen(false);
      return;
    }
    setSubmitting(true);
    try {
      const data = buildDelegateForm(form.groups, values);
      data.append('ticket_id', String(category.id));
      data.append('attendence_type', 'PHYSICAL');
      data.append('accompanied', 'NO');
      data.append('registration_type', 'single');
      data.append('grand_total', '0');
      data.append('order_id', '');
      data.append('payment_token', '');
      data.append('payment_session', '');
      data.append('acknowleadgment', '');

      const result = await smartEventPost<{
        success?: boolean;
        message?: string | string[];
        registration_number?: string | number;
      }>('/Register-Delegate', data);

      if (!result.ok || result.success === false) {
        return messageList(
          result.message,
          'Registration failed. Please try again.',
        );
      }
      setRegistrationNumber(
        result.registration_number != null
          ? String(result.registration_number)
          : '',
      );
    } catch {
      return [
        'Something went wrong while submitting your registration. Please try again.',
      ];
    } finally {
      setSubmitting(false);
    }
  }

  let body: React.ReactNode;
  if (registrationNumber !== null) {
    body = (
      <Notice
        success
        title={successTitle}
        message={successMessage}
        registrationNumber={registrationNumber}
      />
    );
  } else if (!open) {
    body = <Notice title={closedTitle} message={closedMessage} />;
  } else if (!category) {
    body = (
      <>
        <p
          className="mb-5 text-sm sm:text-base"
          style={{ color: 'var(--text)' }}
        >
          {intro}
        </p>
        <div className="panel p-6 sm:p-8">
          <h2
            className="text-xl font-semibold text-center mb-6"
            style={{
              fontFamily: 'var(--font-poppins),sans-serif',
              color: 'var(--ink)',
            }}
          >
            Which team are you with?
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c)}
                className="cat-card p-6 border rounded-2xl text-center"
                style={{ borderColor: 'var(--border)' }}
              >
                <h3
                  className="text-lg font-semibold"
                  style={{
                    color: 'var(--ink)',
                    fontFamily: 'var(--font-poppins),sans-serif',
                  }}
                >
                  {c.label}
                </h3>
              </button>
            ))}
          </div>
        </div>
      </>
    );
  } else if (form.kind === 'error') {
    body = (
      <div className="panel p-10 text-center">
        <p className="text-red-600 mb-4">
          Failed to load the registration form. Please try again.
        </p>
        <button
          onClick={() => load(category.id)}
          className="btn-primary px-6 py-2.5 rounded-lg text-white text-sm font-semibold"
        >
          Try again
        </button>
      </div>
    );
  } else if (form.kind !== 'ready') {
    body = (
      <div className="panel p-10 text-center">
        <div
          className="animate-spin w-12 h-12 border-4 rounded-full mx-auto mb-4"
          style={{ borderColor: 'var(--red)', borderTopColor: 'transparent' }}
        />
        <p style={{ color: 'var(--muted)' }}>Loading…</p>
      </div>
    );
  } else {
    body = (
      <>
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
          <p className="text-sm sm:text-base" style={{ color: 'var(--text)' }}>
            {categories.length > 1 ? (
              <>
                Registering with the <strong>{category.label}</strong> team.
              </>
            ) : (
              intro
            )}
          </p>
          {categories.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setCategory(null);
                setForm({ kind: 'idle' });
              }}
              disabled={submitting}
              className="text-sm underline disabled:opacity-50"
              style={{ color: 'var(--sky2)' }}
            >
              Change team
            </button>
          )}
        </div>
        <DelegateForm
          // Remount per category so answers start fresh.
          key={category.id}
          groups={form.groups}
          submitLabel="Submit registration"
          submitting={submitting}
          onSubmit={handleSubmit}
        />
      </>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: 'var(--light)' }}
    >
      <SiteHeader eyebrow={eyebrow} title={title} />
      <main
        className="flex-1"
        style={{
          maxWidth: 1160,
          margin: '0 auto',
          width: '100%',
          padding: '40px 16px 64px',
        }}
      >
        {body}
      </main>
    </div>
  );
}

function Notice({
  success = false,
  title,
  message,
  registrationNumber,
}: {
  success?: boolean;
  title: string;
  message: string;
  registrationNumber?: string;
}) {
  return (
    <div className="flex justify-center">
      <div className="panel p-8 text-center max-w-lg w-full">
        {success && (
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg
              className="w-10 h-10 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
        )}
        <h2
          className="text-2xl font-bold mb-4"
          style={{
            color: 'var(--ink)',
            fontFamily: 'var(--font-poppins),sans-serif',
          }}
        >
          {title}
        </h2>
        <p style={{ color: 'var(--muted)' }}>{message}</p>
        {registrationNumber && (
          <div
            className="mt-6 p-4 rounded-lg border"
            style={{
              background: 'rgba(91,185,210,0.1)',
              borderColor: 'rgba(91,185,210,0.4)',
            }}
          >
            <p
              className="text-xs uppercase tracking-wide font-semibold"
              style={{ color: 'var(--sky2)' }}
            >
              Registration number
            </p>
            <p
              className="text-2xl font-bold font-mono mt-1"
              style={{ color: 'var(--ink)' }}
            >
              {registrationNumber}
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
              Keep this for check-in.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
