import { useNavigate, useParams } from 'react-router';
import { useApplication, useUpdateApplication } from '../api/applications';
import ApplicationForm, { toApplicationInput } from '../components/ApplicationForm';
import Spinner from '../components/Spinner';
import ErrorAlert from '../components/ErrorAlert';

export default function EditApplicationPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data, isPending, error } = useApplication(id);
  const update = useUpdateApplication(id);

  if (isPending) return <Spinner />;
  if (error || !data) return <ErrorAlert error={error} />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">
        Edit · {data.company} <span className="font-normal text-slate-500">({data.role})</span>
      </h1>
      <ApplicationForm
        initial={data}
        submitLabel="Save changes"
        onCancel={() => navigate(`/applications/${id}`)}
        onSubmit={async (values) => {
          await update.mutateAsync(toApplicationInput(values, 'edit'));
          navigate(`/applications/${id}`);
        }}
      />
    </div>
  );
}
