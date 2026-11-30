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
