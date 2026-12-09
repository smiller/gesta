const counted = (n: number): string => n.toLocaleString("en-US") + (n === 1 ? " match" : " matches");
export const countLine = (rows: number, cappedAt: number | null = null): string =>
  cappedAt !== null ? "Showing the first " + counted(cappedAt) + " — narrow your search." : rows ? counted(rows) : "";
