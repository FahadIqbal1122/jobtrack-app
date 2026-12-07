import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStats } from '../api/applications';
import { STATUSES, STATUS_LABEL, type Status } from '../lib/types';
import Spinner from '../components/Spinner';
import ErrorAlert from '../components/ErrorAlert';

const BAR_COLOR: Record<Status, string> = {
  WISHLIST: 'bg-slate-400',
  APPLIED: 'bg-blue-500',
  INTERVIEW: 'bg-amber-500',
  OFFER: 'bg-green-500',
  REJECTED: 'bg-red-500',
  WITHDRAWN: 'bg-zinc-400',
};

/** "2026-12-07" → "7 Dec" (parsed by hand so the label never shifts by a timezone). */
function weekLabel(isoDate: string) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export default function DashboardPage() {
  const { data: stats, isPending, error } = useStats();

  if (isPending) return <Spinner />;
  if (error || !stats) return <ErrorAlert error={error} />;

  if (stats.total === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <div className="card p-12 text-center">
          <p className="text-slate-600">Your dashboard fills up as you add applications.</p>
          <Link to="/applications/new" className="btn-primary mt-4">
            Add your first application
          </Link>
        </div>
      </div>
    );
  }

  const active = stats.byStatus.APPLIED + stats.byStatus.INTERVIEW;
  const maxStatus = Math.max(...STATUSES.map((s) => stats.byStatus[s]), 1);
  const chartData = stats.perWeek.map((w) => ({ week: weekLabel(w.weekStart), count: w.count }));
  const thisWeek = stats.perWeek.at(-1)?.count ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <Link to="/applications/new" className="btn-primary">
          + New application
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Total" value={stats.total} hint={`${thisWeek} this week`} />
        <StatCard label="Active" value={active} hint="applied + interviewing" />
        <StatCard label="Interviews" value={stats.byStatus.INTERVIEW} />
        <StatCard label="Offers" value={stats.byStatus.OFFER} />
        <StatCard
          label="Response rate"
          value={stats.responseRate == null ? '—' : `${Math.round(stats.responseRate * 100)}%`}
          hint={`${stats.responded} of ${stats.applied} applied`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Applications per week
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  formatter={(value) => [value, 'Applications']}
                  labelFormatter={(label) => `Week of ${label}`}
                />
                <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">By status</h2>
          <ul className="space-y-3">
            {STATUSES.map((s) => (
              <li key={s}>
                <Link to={`/applications?status=${s}`} className="group block">
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-700 group-hover:text-indigo-600">{STATUS_LABEL[s]}</span>
                    <span className="font-medium tabular-nums">{stats.byStatus[s]}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div
                      className={`h-2 rounded-full ${BAR_COLOR[s]}`}
                      style={{ width: `${(stats.byStatus[s] / maxStatus) * 100}%` }}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}
