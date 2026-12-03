// Prevent spreadsheet formula interpretation of untrusted curriculum labels.
export function csvCell(value) {
  let text=String(value ?? '')
  if (/^[\t\r\n]/u.test(text) || /^[\s\u0000-\u001f]*[=+\-@]/u.test(text)) text=`'${text}`
  return `"${text.replaceAll('"','""')}"`
}
export function csvDocument(rows) {
  return '\uFEFF' + rows.map(row=>row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}
