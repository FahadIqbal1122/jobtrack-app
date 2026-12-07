import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useApplication, useDeleteApplication, useUpdateApplication } from '../api/applications';
import { ApiError } from '../lib/api';
import { STATUSES, STATUS_LABEL, type Status } from '../lib/types';
import { formatDate, formatDateTime, formatSalary } from '../lib/format';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import ErrorAlert from '../components/ErrorAlert';

export default function ApplicationDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: app, isPending, error } = useApplication(id);
  const update = useUpdateApplication(id);
  const remove = useDeleteApplication();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isPending) return <Spinner />;
  if (error instanceof ApiError && error.status === 404) {
    return (
      <div className="card p-12 text-center">
        <p className="text-slate-600">This application doesn't exist (or was deleted).</p>
        <Link to="/applications" className="btn-secondary mt-4">
          Back to applications
        </Link>
      </div>
    );
  }
  if (error || !app) return <ErrorAlert error={error} />;

  const changeStatus = (status: Status) => {
    if (status !== app.status) update.mutate({ status });
  };

  const handleDelete = () =>
    remove.mutate(app.id, { onSuccess: () => navigate('/applications', { replace: true }) });

  return (
    <div className="space-y-6">
      <Link to="/applications" className="text-sm text-slate-500 hover:text-slate-800">
        ← All applications
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{app.company}</h1>
          <p className="text-slate-600">{app.role}</p>
        </div>
        <div className="flex gap-2">
          <Link to={`/applications/${app.id}/edit`} className="btn-secondary">
            Edit
          </Link>
          {confirmDelete ? (
            <>
              <button type="button" className="btn-danger" onClick={handleDelete} disabled={remove.isPending}>
                {remove.isPending ? 'Deleting…' : 'Confirm delete'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setConfirmDelete(false)}>
                Cancel
              </button>
            </>
          ) : (
            <button type="button" className="btn-secondary text-red-600" onClick={() => setConfirmDelete(true)}>
              Delete
            </button>
          )}
        </div>
      </div>

      <ErrorAlert error={update.error ?? remove.error} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card space-y-6 p-6 lg:col-span-2">
          <div>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Move to</h2>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={update.isPending}
                  onClick={() => changeStatus(s)}
                  className={`rounded-full px-3 py-1 text-sm ring-1 ring-inset transition-colors ${
                    s === app.status
                      ? 'bg-indigo-600 text-white ring-indigo-600'
                      : 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {STATUS_LABEL[s]}
                </button>
              ))}
            </div>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Status">
              <StatusBadge status={app.status} />
            </Detail>
            <Detail label="Date applied">{formatDate(app.appliedAt)}</Detail>
            <Detail label="Location">{app.location || '—'}</Detail>
            <Detail label="Source">{app.source || '—'}</Detail>
            <Detail label="Salary">{formatSalary(app.salaryMin, app.salaryMax)}</Detail>
            <Detail label="Job posting">
              {app.jobUrl ? (
                <a href={app.jobUrl} target="_blank" rel="noreferrer" className="break-all text-indigo-600 hover:underline">
                  Open link ↗
                </a>
              ) : (
                '—'
              )}
            </Detail>
          </dl>

          <div>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Notes</h2>
            <p className="whitespace-pre-wrap text-sm text-slate-700">{app.notes || 'No notes yet.'}</p>
          </div>

          <p className="text-xs text-slate-400">
            Created {formatDateTime(app.createdAt)} · Updated {formatDateTime(app.updatedAt)}
          </p>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">History</h2>
          <ol className="relative space-y-5 border-l border-slate-200 pl-5">
            {(app.events ?? []).map((e, i) => (
              <li key={`${e.changedAt}-${i}`} className="relative">
                <span className="absolute -left-[26px] top-1 h-3 w-3 rounded-full border-2 border-white bg-indigo-500" />
                <div className="flex flex-wrap items-center gap-1.5 text-sm">
                  {e.fromStatus ? (
                    <>
                      <StatusBadge status={e.fromStatus} />
                      <span className="text-slate-400">→</span>
                    </>
                  ) : (
                    <span className="text-slate-500">Created as</span>
                  )}
                  <StatusBadge status={e.toStatus} />
                </div>
                <time className="mt-1 block text-xs text-slate-500">{formatDateTime(e.changedAt)}</time>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-800">{children}</dd>
    </div>
  );
}
