import type { ToolId } from '@/components/lab/Tools';

export const TOOLS: { id: ToolId; name: string; blurb: string }[] = [
  { id: 'germinator', name: 'Germinator', blurb: 'Grow a cover: a species, a colour, a number.' },
  { id: 'colony', name: 'Colony', blurb: 'Plant cells on a plate and watch them meet.' },
  { id: 'mutator', name: 'Mutator', blurb: 'Type a word and bacteria grow into it.' },
  { id: 'pressing-plant', name: 'Pressing Plant', blurb: 'Press a record with colonies in the wax.' },
];
