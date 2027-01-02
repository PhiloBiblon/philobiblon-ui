// The search ranks by text: a record looked up by its whole PhiloBiblon ID goes on top.
export function exactIdFirst (results, query) {
  const id = query.trim().toLowerCase()
  const isExact = item => item.value.pbid?.toLowerCase() === id
  return [...results.filter(isExact), ...results.filter(item => !isExact(item))]
}
