import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Code2 } from 'lucide-react';
import { useApi } from '../ui/useApi';
import { ErrorBox, PageHeader, PageLoading } from '../ui/kit';
import SchemaDiagram, { StructureTable } from '../components/SchemaDiagram';
import DataTables from '../components/DataTables';
import { tableLabels } from '../lib/schema';

export default function DatabaseView() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi<any>(`/practice/sql/sets/${id}`);
  if (loading) return <PageLoading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return (
    <div className="space-y-5">
      <PageHeader title={data.name} desc={<span className="font-mono">{data.code}</span>}
        actions={<><Link to="/app/databases" className="btn-outline"><ArrowLeft className="h-4 w-4" /> Kho CSDL</Link><Link to={`/app/practice/sql/${id}`} className="btn-primary"><Code2 className="h-4 w-4" /> Luyện SQL với bộ này</Link></>} />
      <div className="card p-5 text-sm leading-relaxed text-slate-700">{data.description}</div>
      <div className="card p-5"><div className="mb-3 font-semibold">Sơ đồ quan hệ</div><SchemaDiagram diagram={data.diagram} /></div>
      <div className="card p-5"><div className="mb-3 font-semibold">Cấu trúc bảng (khóa chính, khóa ngoại)</div><StructureTable diagram={data.diagram} /></div>
      <div className="card p-5"><div className="mb-3 font-semibold">Dữ liệu mẫu</div><DataTables tables={data.tables} labels={tableLabels(data.diagram)} /></div>
      <details className="card p-5"><summary className="cursor-pointer font-semibold">Câu lệnh khởi tạo (CREATE TABLE)</summary><pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 p-4 font-mono text-xs text-slate-100">{data.schema_sql}</pre></details>
    </div>
  );
}
