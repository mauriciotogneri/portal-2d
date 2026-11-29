/**
 * Whether the editor is the screen just left, so the home screen highlights
 * its row on the way back. Kept in memory only. Development only.
 */

let editorLeft = false // Set as the editor closes, cleared once the home screen has read it

/**
 * Records that the editor is closing.
 */
export function rememberEditorLeft(): void {
  editorLeft = true
}

/**
 * Reads whether the editor is the screen just left, and forgets it, so only
 * the arrival straight from the editor highlights its row.
 * @returns True on the way back from the editor
 */
export function takeEditorLeft(): boolean {
  const left = editorLeft
  editorLeft = false
  return left
}
