import { ApiError } from '../lib/api';

/** Shows an error from a failed request in a red box. Renders nothing when there's no error. */
export default function ErrorAlert({ error }: { error: unknown }) {
  if (!error) return null;
  const message =
    error instanceof ApiError
      ? error.message
      : 'Could not reach the server. Is the API running?';
  return (
    <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
      {message}
    </div>
  );
}
