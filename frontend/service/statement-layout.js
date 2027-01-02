const MAX_COLUMNS = 3
const MIN_FILLED_RATIO = 0.6

/**
 * Whether the values of a statement read better as a table, one column per qualifier: only when
 * several values share a few qualifiers. Otherwise most cells would be empty or too narrow, and
 * each value lists its own qualifiers below it.
 */
export function isTabular (values, qualifierIds) {
  if (values.length < 2 || qualifierIds.length === 0 || qualifierIds.length > MAX_COLUMNS) {
    return false
  }
  const filledCells = values.reduce(
    (total, value) => total + qualifierIds.filter(id => value.qualifiers?.[id]?.length).length, 0)
  return filledCells / (values.length * qualifierIds.length) >= MIN_FILLED_RATIO
}
