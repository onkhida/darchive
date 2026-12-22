/**
 * How much of a song's lyrics a playlist page carries.
 *
 *   excerpt   lines with a note, and one line either side. The rest never reach the page.
 *   full      every line in the file. Only for songs old enough to print freely.
 */
export const LYRICS_MODE: LyricsMode = 'excerpt'

export type LyricsMode = 'excerpt' | 'full'
