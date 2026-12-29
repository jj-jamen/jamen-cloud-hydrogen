/** Turns the packed land runs into one number per cell: the index of its place, or -1 for the sea. */
export function unpackLand(land: string, cells: number) {
  const place = new Int16Array(cells).fill(-1);
  let at = 0;
  for (const run of land.split(" ")) {
    const [skip = 0, length = 0, index = 0] = run.split(".").map((value) => Number.parseInt(value, 36));
    at += skip;
    place.fill(index, at, at + length);
    at += length;
  }
  return place;
}
