'use client';

import { Colony, Germinator, Mutator, PressingPlant, type ToolId } from '@/components/lab/Tools';

const MAP = { germinator: Germinator, 'pressing-plant': PressingPlant, colony: Colony, mutator: Mutator };

/** Client switch so server pages can pick a tool by id. */
export function LabTool({ id }: { id: ToolId }) {
  const Tool = MAP[id];
  return <Tool />;
}
