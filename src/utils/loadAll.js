const PAGE = 1000;

// База віддає не більше 1000 рядків за раз, тому дочитуємо частинами.
// make(): щоразу новий запит із сортуванням
export async function loadAll(make) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await make().range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}
