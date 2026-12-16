import CodeMirror from '@uiw/react-codemirror';
import { sql, SQLite } from '@codemirror/lang-sql';
import { keymap } from '@codemirror/view';
import { useMemo } from 'react';

export default function SqlEditor({ value, onChange, onRun, height = '180px', tables, readOnly }: {
  value: string; onChange?: (v: string) => void; onRun?: () => void; height?: string; tables?: Record<string, string[]>; readOnly?: boolean;
}) {
  const ext = useMemo(() => [
    sql({ dialect: SQLite, schema: tables, upperCaseKeywords: true }),
    keymap.of([{ key: 'Ctrl-Enter', mac: 'Cmd-Enter', run: () => { onRun?.(); return true; } }]),
  ], [tables, onRun]);
  return (
    <div className="overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
      <CodeMirror value={value} height={height} extensions={ext} onChange={onChange} readOnly={readOnly} placeholder="-- Viết câu lệnh SQL tại đây (Ctrl + Enter để chạy)"
        basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: true, autocompletion: true }} />
    </div>
  );
}
