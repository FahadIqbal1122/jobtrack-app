import { useDeferredValue, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useApplications } from '../api/applications';
import { STATUSES, STATUS_LABEL, type Status } from '../lib/types';
import { formatDate, formatDateTime } from '../lib/format';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import ErrorAlert from '../components/ErrorAlert';

const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: '-appliedAt', label: 'Applied (latest)' },
  { value: 'appliedAt', label: 'Applied (earliest)' },
  { value: '-updatedAt', label: 'Recently updated' },
  { value: 'company', label: 'Company A–Z' },
];

export default function ApplicationsPage() {
  // Filters live in the URL (?status=...&q=...&sort=...) so they survive a refresh and can be shared.
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') as Status | null) ?? undefined;
  const sort = params.get('sort') ?? '-createdAt';

  // The search box updates instantly; the request uses a "deferred" copy so typing stays smooth.
  const [search, setSearch] = useState(params.get('q') ?? '');
  const q = useDeferredValue(search.trim());

  const updateParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if ((params.get('q') ?? '') !== q) updateParam('q', q || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const { data, isPending, isFetching, error } = useApplications({ status, q: q || undefined, sort });
  const navigate = useNavigate();
  const hasFilters = Boolean(status || q);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Applications</h1>
          <p className="text-sm text-slate-500">
            {data ? `${data.length} ${data.length === 1 ? 'application' : 'applications'}` : ' '}
            {isFetching && !isPending && <span className="ml-2 text-slate-400">updating…</span>}
          </p>
        </div>
        <Link to="/applications/new" className="btn-primary">
          + New application
        </Link>
      </div>

      <div className="card flex flex-wrap gap-3 p-4">
        <input
          type="search"
          className="input max-w-xs flex-1"
          placeholder="Search company or role…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input w-auto"
          value={status ?? ''}
          onChange={(e) => updateParam('status', e.target.value || undefined)}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <select
          className="input w-auto"
          value={sort}
          onChange={(e) => updateParam('sort', e.target.value === '-createdAt' ? undefined : e.target.value)}
          aria-label="Sort"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {hasFilters && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setSearch('');
              setParams({}, { replace: true });
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      <ErrorAlert error={error} />

      {isPending ? (
        <Spinner />
      ) : data && data.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-slate-600">{hasFilters ? 'No applications match these filters.' : 'No applications yet.'}</p>
          {!hasFilters && (
            <Link to="/applications/new" className="btn-primary mt-4">
              Add your first application
            </Link>
          )}
        </div>
      ) : (
        data && (
          <div className="card overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Company / Role</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Applied</th>
                  <th className="px-4 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((app) => (
                  <tr
                    key={app.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => navigate(`/applications/${app.id}`)}
                  >
                    <td className="px-4 py-3">
                      <Link
                        to={`/applications/${app.id}`}
                        className="font-medium text-slate-900 hover:text-indigo-600"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {app.company}
                      </Link>
                      <div className="text-slate-500">{app.role}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{app.location || '—'}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(app.appliedAt)}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDateTime(app.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
}
