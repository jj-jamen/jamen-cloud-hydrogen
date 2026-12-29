export type StorePicture = { url: string; width: number; height: number };

/** The attributes of a picture in the store's Files, at the sizes its server can make. */
export function storePicture({ url, width, height }: StorePicture, sizes: string, widths: readonly number[]) {
  // The server never makes a picture larger than it is.
  const real = [...widths.filter((each) => each < width), Math.min(width, Math.max(...widths))];
  return {
    src: `${url}&width=480`,
    srcSet: real.map((each) => `${url}&width=${each} ${each}w`).join(", "),
    sizes,
    alt: "",
    width,
    height,
    loading: "lazy",
    decoding: "async",
  } as const;
}
