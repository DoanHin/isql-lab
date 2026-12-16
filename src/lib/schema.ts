import type { Diagram } from '../components/SchemaDiagram';
export function editorSchema(d?: Diagram | null): Record<string, string[]> | undefined {
  if (!d) return undefined;
  const o: Record<string, string[]> = {};
  for (const t of d.tables) o[t.name] = t.columns.map((c) => c.name);
  return o;
}
export function tableLabels(d?: Diagram | null): Record<string, string> {
  const o: Record<string, string> = {};
  for (const t of d?.tables || []) o[t.name] = t.label;
  return o;
}
