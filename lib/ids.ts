export function nid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function seqId(prefix: string, index: number): string {
  return `${prefix}_${index + 1}`;
}
