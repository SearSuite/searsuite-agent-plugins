export function commandReference(catalog) {
  const lines = [
    'SearSuite native command reference. Use searsuite_run_command with scope, id, revision and the indicated input.',
    'Get revision from searsuite_query or the last successful command. Native coordinates ' +
      'are zero-based [row, column]. A1 is [0, 0]. Ranges include both endpoints. Sheet IDs ' +
      'come from activeSheetId or sheets[].id in searsuite_commands. Omit input for void. A ' +
      'question mark marks an optional property. Each quoted literal is an accepted value. ' +
      'Pick one union branch. Use JSON booleans and numbers directly. A JSON value may be a ' +
      'string, number, boolean, null, array or object. Each example is the value for input.',
    'Example tool arguments: {"scope":"sheet","id":"sheet.resizeRows","revision":"<latest sheet revision>","input":{"index":0,"size":36}}.',
  ]
  for (const [scope, entries] of Object.entries(catalog)) {
    lines.push('Scope: ' + scope)
    for (const [id, entry] of Object.entries(entries)) {
      let line = id + ' — ' + entry.description + ' Input: ' + entry.input
      if (entry.parameters) line += ' ' + entry.parameters
      if (entry.note) line += ' ' + entry.note
      if (entry.example !== undefined) line += ' Example: ' + JSON.stringify(entry.example)
      lines.push(line)
    }
  }
  return lines.join('\n')
}
