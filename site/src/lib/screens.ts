import type { ImageMetadata } from 'astro';
import type { ProjectItem } from '../content-source';

/** Pictures by their key, which is the file name without its ending. */
export type Pictures = Readonly<Record<string, ImageMetadata>>;

export const picturesByKey = (files: Record<string, ImageMetadata>): Pictures =>
  Object.fromEntries(
    Object.entries(files).map(([path, image]) => [
      path.replace(/^.*\//, '').replace(/\.\w+$/, ''),
      image,
    ]),
  );

export interface Screen {
  image: ImageMetadata;
  /** Describes the picture for people who cannot see it. */
  alt: string;
  caption?: string | undefined;
}

/** A missing file stops the build. Otherwise the page would go live without its picture. */
export function toScreen({ text, caption, imageKey, project }: ProjectItem, all: Pictures): Screen {
  const image = imageKey ? all[imageKey] : undefined;
  if (!image) {
    throw new Error(
      `The project "${project}" needs the picture "${imageKey}", but src/assets/projects has no file with that name.`,
    );
  }
  return { image, alt: text, caption };
}
