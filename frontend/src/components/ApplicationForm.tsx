// One form used for both "New application" and "Edit application".
// React Hook Form manages the inputs; Zod checks them before anything is sent to the API.

import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ApiError } from '../lib/api';
import { STATUSES, STATUS_LABEL, type Application, type ApplicationInput } from '../lib/types';
import ErrorAlert from './ErrorAlert';

const wholeNumber = z.string().trim().regex(/^\d*$/, 'Whole number, no commas');

// Every input is a string in the browser; we convert to numbers when building the request.
const schema = z
  .object({
    company: z.string().trim().min(1, 'Company is required').max(255),
    role: z.string().trim().min(1, 'Role is required').max(255),
    location: z.string().trim().max(255),
    jobUrl: z.union([z.literal(''), z.url('Must be a full URL, e.g. https://...')]),
    source: z.string().trim().max(100),
    salaryMin: wholeNumber,
    salaryMax: wholeNumber,
    status: z.enum(STATUSES),
    appliedAt: z.string(),
    notes: z.string().max(5000),
  })
  .refine((v) => !v.salaryMin || !v.salaryMax || Number(v.salaryMin) <= Number(v.salaryMax), {
    message: 'Max must be greater than or equal to min',
    path: ['salaryMax'],
  });

export type ApplicationFormValues = z.infer<typeof schema>;

function toFormValues(app?: Application): ApplicationFormValues {
  return {
    company: app?.company ?? '',
    role: app?.role ?? '',
    location: app?.location ?? '',
    jobUrl: app?.jobUrl ?? '',
    source: app?.source ?? '',
    salaryMin: app?.salaryMin?.toString() ?? '',
    salaryMax: app?.salaryMax?.toString() ?? '',
    status: app?.status ?? 'APPLIED',
    appliedAt: app?.appliedAt ?? '',
    notes: app?.notes ?? '',
  };
}

/**
 * Converts form strings into the API body.
 * Creating: empty fields are left out. Editing: empty text fields are sent as "" to clear them.
 */
export function toApplicationInput(v: ApplicationFormValues, mode: 'create' | 'edit'): ApplicationInput {
  const text = (s: string) => (mode === 'edit' ? s : s || undefined);
  return {
    company: v.company,
    role: v.role,
    location: text(v.location),
    jobUrl: text(v.jobUrl),
    source: text(v.source),
    salaryMin: v.salaryMin ? Number(v.salaryMin) : undefined,
    salaryMax: v.salaryMax ? Number(v.salaryMax) : undefined,
    status: v.status,
    appliedAt: v.appliedAt || undefined,
    notes: text(v.notes),
  };
}

interface Props {
  initial?: Application;
  submitLabel: string;
  onSubmit: (values: ApplicationFormValues) => Promise<unknown>;
  onCancel: () => void;
}

export default function ApplicationForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(initial),
  });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch (err) {
      // Show the server's per-field validation messages next to the right inputs.
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          const name = (field === 'salaryRangeValid' ? 'salaryMax' : field) as keyof ApplicationFormValues;
          setError(name, { message });
        }
      } else {
        setError('root', { message: err instanceof ApiError ? err.message : 'Could not reach the server' });
      }
    }
  });

  return (
    <form onSubmit={submit} className="card space-y-6 p-6" noValidate>
      {errors.root?.message && <ErrorAlert error={new ApiError(0, errors.root.message)} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company *" error={errors.company?.message}>
          <input className="input" autoFocus {...register('company')} />
        </Field>
        <Field label="Role *" error={errors.role?.message}>
          <input className="input" {...register('role')} />
        </Field>
        <Field label="Status" error={errors.status?.message}>
          <select className="input" {...register('status')}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date applied" error={errors.appliedAt?.message}>
          <input type="date" className="input" {...register('appliedAt')} />
        </Field>
        <Field label="Location" error={errors.location?.message}>
          <input className="input" placeholder="e.g. Dubai, Remote" {...register('location')} />
        </Field>
        <Field label="Source" error={errors.source?.message}>
          <input className="input" placeholder="e.g. LinkedIn, Bayt, referral" {...register('source')} />
        </Field>
        <Field label="Salary min" error={errors.salaryMin?.message}>
          <input className="input" inputMode="numeric" {...register('salaryMin')} />
        </Field>
        <Field label="Salary max" error={errors.salaryMax?.message}>
          <input className="input" inputMode="numeric" {...register('salaryMax')} />
        </Field>
      </div>

      <Field label="Job posting URL" error={errors.jobUrl?.message}>
        <input className="input" placeholder="https://..." {...register('jobUrl')} />
      </Field>

      <Field label="Notes" error={errors.notes?.message}>
        <textarea className="input min-h-28" {...register('notes')} />
      </Field>

      <div className="flex justify-end gap-3">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {error && <p className="field-error">{error}</p>}
    </label>
  );
}
