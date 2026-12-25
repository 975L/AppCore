// Reads the query of an address the site sends the app back to
export function parse(url: string): {
  queryParams: Record<string, string> | null;
} {
  return { queryParams: Object.fromEntries(new URL(url).searchParams) };
}
