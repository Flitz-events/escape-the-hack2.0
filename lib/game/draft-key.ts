// Device-local drafts must never leak between sessions or teams sharing a tablet.
export function draftPrefix(scope: string, area: string) {
  return `eth-draft-v2:${encodeURIComponent(scope)}:${area}:`;
}
export function draftKey(scope: string, area: string, id: string) {
  return draftPrefix(scope,area)+id;
}
