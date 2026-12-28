/** Quote CSV cells and keep potentially executable spreadsheet formulas as text. */
export function csvCell(value: string | number) {
  const raw=String(value);
  const safe=typeof value==="string" && (/^[\s\uFEFF]*[=+@-]/.test(raw)||/^[\t\r\n]/.test(raw)) ? "'"+raw : raw;
  return `"${safe.replaceAll('"','""')}"`;
}
