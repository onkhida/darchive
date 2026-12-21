import rehypeKatex from 'rehype-katex'
import remarkMath from 'remark-math'
import rehypeLayout from './rehype-layout.mjs'
import remarkHabits from './remark-habits.mjs'

/** Used by the site and by the saved versions, so both read the same way. */
export const markdownOptions = {
  remarkPlugins: [remarkMath, remarkHabits],
  rehypePlugins: [rehypeKatex, rehypeLayout],
  smartypants: { quotes: true, dashes: false, ellipses: false },
}
