import { useNavigate } from 'react-router';
import { useCreateApplication } from '../api/applications';
import ApplicationForm, { toApplicationInput } from '../components/ApplicationForm';

export default function NewApplicationPage() {
  const navigate = useNavigate();
  const create = useCreateApplication();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">New application</h1>
      <ApplicationForm
        submitLabel="Save application"
        onCancel={() => navigate('/applications')}
        onSubmit={async (values) => {
          const created = await create.mutateAsync(toApplicationInput(values, 'create'));
          navigate(`/applications/${created.id}`);
        }}
      />
    </div>
  );
}
