import type { ImageMetadata } from 'astro';
import { expect, it } from 'vitest';
import type { ProjectItem } from '../content-source';
import { picturesByKey, toScreen } from './screens';

const image: ImageMetadata = { src: '/form.png', width: 10, height: 10, format: 'png' };
const item: ProjectItem = {
  project: 'first',
  type: 'Screen',
  text: 'The form',
  imageKey: 'filled-form',
  showOnSite: true,
};

it('finds a picture by its file name', () => {
  const pictures = picturesByKey({ '../assets/projects/filled-form.png': image });
  expect(toScreen(item, pictures)).toEqual({ image, alt: 'The form', caption: undefined });
});

it('stops the build when the file is missing', () => {
  expect(() => toScreen(item, {})).toThrow('needs the picture "filled-form"');
});
