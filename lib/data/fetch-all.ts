import "server-only"

const PAGE = 1000

type PageableQuery = {
  range(
    from: number,
    to: number
  ): PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>
}

/**
 * Reads every row of a query. A single request stops at 1,000 rows without
 * saying so. Give the query a fixed order, ending in a unique column, so rows
 * don't shift between pages.
 */
export async function fetchAllOrThrow<Row>(query: PageableQuery): Promise<Row[]> {
  const rows: Row[] = []
  while (true) {
    const { data, error } = await query.range(rows.length, rows.length + PAGE - 1)
    if (error) throw new Error(error.message)
    rows.push(...((data ?? []) as Row[]))
    if (!data || data.length < PAGE) return rows
  }
}

/** The same, for pages that would rather show nothing than fail. */
export async function fetchAll<Row>(label: string, query: PageableQuery): Promise<Row[]> {
  try {
    return await fetchAllOrThrow<Row>(query)
  } catch (error) {
    console.error(label, error)
    return []
  }
}
