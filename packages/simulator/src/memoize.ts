/**
 * Memoize a function keyed by the identity of its object arguments.
 * Entries are released when any key object is garbage-collected.
 */
export function memoize<Args extends [object, ...object[]], Result>(
  compute: (...args: Args) => Result
): (...args: Args) => Result {
  const cache = new WeakMap<object, unknown>()

  return (...args: Args): Result => {
    let node = cache
    for (const key of args.slice(0, -1)) {
      const child = node.get(key)
      if (child instanceof WeakMap) {
        node = child as WeakMap<object, unknown>
      } else {
        const created = new WeakMap<object, unknown>()
        node.set(key, created)
        node = created
      }
    }

    const leaf = args[args.length - 1]
    if (node.has(leaf)) return node.get(leaf) as Result

    const result = compute(...args)
    node.set(leaf, result)
    return result
  }
}
