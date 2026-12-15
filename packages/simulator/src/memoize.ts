interface MemoNode {
  weak?: WeakMap<object, MemoNode>
  strong?: Map<unknown, MemoNode>
  result?: unknown
}

const isWeakKey = (key: unknown): key is object =>
  (typeof key === 'object' && key !== null) || typeof key === 'function'

/** Memoize a function by argument identity: object keys are held weakly, primitive keys strongly. */
export function memoize<Args extends unknown[], Result>(
  compute: (...args: Args) => Result
): (...args: Args) => Result {
  const root: MemoNode = {}

  return (...args: Args): Result => {
    let node = root
    for (const key of args) {
      if (isWeakKey(key)) {
        const next = node.weak?.get(key)
        if (next) {
          node = next
          continue
        }
        const child: MemoNode = {}
        const weak = (node.weak ??= new WeakMap())
        weak.set(key, child)
        node = child
      } else {
        const next = node.strong?.get(key)
        if (next) {
          node = next
          continue
        }
        const child: MemoNode = {}
        const strong = (node.strong ??= new Map())
        strong.set(key, child)
        node = child
      }
    }

    if ('result' in node) return node.result as Result

    const result = compute(...args)
    node.result = result
    return result
  }
}
