import type { Screenshot } from "~/content/case-studies";
import { FILES } from "~/content/projects";

export const screenshotPicture = ({ file, width, height }: Screenshot) => ({
  url: `${FILES}/${file}`,
  width,
  height,
});
