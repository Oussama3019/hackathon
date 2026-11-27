import { Link, useParams } from "react-router-dom";
import HandoverSheet from "../../components/handover/HandoverSheet";
import { ErrorBox, Loading } from "../../components/ui";
import { useApi } from "../../lib/useApi";
import type { Handover } from "../../types";

export default function HandoverPage() {
  const { id } = useParams();
  const { data, setData, error, loading, reload } = useApi<Handover>(`/handovers/${id}`);
  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return null;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/handovers" className="btn btn-sm">← Everyone leaving</Link>
      <HandoverSheet h={data} onChange={setData} />
      {data.mine && <Link to="/handovers/mine" className="btn btn-ink">Edit my handover →</Link>}
    </div>
  );
}
