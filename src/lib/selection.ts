export const SLOT_COUNT = 5;

export const DEFAULT_SELECTION: (string | null)[] = Array.from(
  { length: SLOT_COUNT },
  () => null,
);

const PARAM = 'gpus';

export function parseSelection(
  search: string,
  validIds: string[],
  slotCount: number = SLOT_COUNT,
): (string | null)[] {
  const params = new URLSearchParams(search);
  if (!params.has(PARAM)) {
    return Array.from({ length: slotCount }, (_, index) => DEFAULT_SELECTION[index] ?? null);
  }

  const requested = (params.get(PARAM) ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  const unique: string[] = [];
  for (const id of requested) {
    if (validIds.includes(id) && !unique.includes(id)) unique.push(id);
    if (unique.length === slotCount) break;
  }

  return Array.from({ length: slotCount }, (_, index) => unique[index] ?? null);
}

export function selectionFromIds(
  requestedIds: string[],
  validIds: string[],
  slotCount: number = SLOT_COUNT,
): (string | null)[] {
  const unique: string[] = [];
  for (const id of requestedIds) {
    if (validIds.includes(id) && !unique.includes(id)) unique.push(id);
    if (unique.length === slotCount) break;
  }

  return Array.from({ length: slotCount }, (_, index) => unique[index] ?? null);
}

export function serializeSelection(ids: (string | null)[]): string {
  return ids.filter((id): id is string => Boolean(id)).join(',');
}
