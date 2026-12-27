/**
 * What counts as "no value" for a statement, qualifier or reference value while it is being
 * edited (#620). A monolingualtext whose language was picked before any text was typed
 * (`{ text: '', language: 'es' }`) is a truthy object, but wikibase-edit rejects it: it must be
 * treated as empty wherever a value is checked or sent.
 */

/** A monolingualtext value (`{ text, language }`) whose text is blank. */
export function isBlankMonolingual (value) {
  return value != null && typeof value === 'object' && 'text' in value &&
    !String(value.text ?? '').trim()
}

/** `null`/`undefined`, `''`, the string `'null'` the forms use for "unset", or a blank monolingualtext. */
export function isEmptyValue (value) {
  return value == null || value === '' || value === 'null' || isBlankMonolingual(value)
}

/**
 * Whether a value being edited is complete enough to be saved (#640). An entity value is the
 * whole autocomplete option (`{ id, label, pbid }`), but only its `id` is sent, so the other
 * fields (e.g. a `null` `pbid`) are ignored. Any other object value (time, quantity,
 * monolingualtext) must have every field set; a string must have non-blank text.
 */
export function isCompleteValue (value) {
  if (isEmptyValue(value)) { return false }
  if (typeof value === 'string') { return !!value.trim() }
  if (typeof value === 'object') {
    if ('id' in value) { return value.id != null && value.id !== '' }
    return Object.values(value).every(v => v != null && v !== '')
  }
  return true
}
