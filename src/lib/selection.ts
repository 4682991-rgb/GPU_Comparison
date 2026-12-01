export const SLOT_COUNT = 5;

export const DEFAULT_SELECTION: (string | null)[] = [
  'rtx-3080-10gb',
  'rtx-4070-ti',
  'rx-7900-xtx',
  null,
  null,
];

const PARAM = 'gpus';

export function parseSelection(search: string, validIds: string[]): (string | null)[] {
  const params = new URLSearchParams(search);
  if (!params.has(PARAM)) return [...DEFAULT_SELECTION];

  const requested = (params.get(PARAM) ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  const unique: string[] = [];
  for (const id of requested) {
    if (validIds.includes(id) && !unique.includes(id)) unique.push(id);
    if (unique.length === SLOT_COUNT) break;
  }

  return Array.from({ length: SLOT_COUNT }, (_, index) => unique[index] ?? null);
}

export function serializeSelection(ids: (string | null)[]): string {
  return ids.filter((id): id is string => Boolean(id)).join(',');
}
