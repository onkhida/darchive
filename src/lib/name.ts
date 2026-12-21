/** "Daniel Eta", each letter heavier than the last: 150 to 850 across ten characters. */
export const nameLetters = [...'Daniel Eta'].map((letter, i, all) => ({
  letter,
  weight: Math.round(150 + (i / (all.length - 1)) * 700),
}))
