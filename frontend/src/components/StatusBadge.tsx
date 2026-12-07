import { STATUS_LABEL, type Status } from '../lib/types';

const COLORS: Record<Status, string> = {
  WISHLIST: 'bg-slate-100 text-slate-700 ring-slate-300',
  APPLIED: 'bg-blue-50 text-blue-700 ring-blue-200',
  INTERVIEW: 'bg-amber-50 text-amber-800 ring-amber-200',
  OFFER: 'bg-green-50 text-green-700 ring-green-200',
  REJECTED: 'bg-red-50 text-red-700 ring-red-200',
  WITHDRAWN: 'bg-zinc-100 text-zinc-600 ring-zinc-300',
};

export default function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${COLORS[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
