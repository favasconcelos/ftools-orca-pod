/**
 * Runs `work` over `items` with at most `limit` calls in flight.
 * @param items What to process.
 * @param limit Most concurrent calls.
 * @param work Async step run for each item.
 * @returns Resolves when every item is done; rejects with the first failure.
 */
export async function mapPool<T>(items: readonly T[], limit: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const lanes = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next];
      next += 1;
      await work(item as T);
    }
  });
  await Promise.all(lanes);
}
