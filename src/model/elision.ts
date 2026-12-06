/* A RANGE OF NUMBERS, ELIDED TO CHICAGO 9.61: under 100 or a multiple of 100,
   every digit; a zero in the tens, the changed part alone; else two digits,
   or all when the digits above them differ. The minimal elision shipped
   first and produced ranges read backwards (151-99, 100-1). The last band
   is narrowed to all digits: a five-figure line number cannot arise (pin:
   elision.test › elideRange: Chicago 9.61's bands) */
function changedPart(a: string, b: string): string {
  let i = 0;
  while (i < b.length - 1 && a.charAt(i) === b.charAt(i)) i++;
  return a + "-" + b.slice(i);
}
const unelided = (a: string, b: string, from: number): boolean => a.length !== b.length || from < 100 || from % 100 === 0;
export function elideRange(from: number, to: number): string {
  if (from === to) return String(from);
  const a = String(from), b = String(to), whole = a + "-" + b;
  if (unelided(a, b, from)) return whole;
  if (Math.floor(from / 10) % 10 === 0) return changedPart(a, b);
  return a.slice(0, -2) === b.slice(0, -2) ? a + "-" + b.slice(-2) : whole;
}
