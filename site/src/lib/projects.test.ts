import { expect, it } from 'vitest';
import { projectTone } from './projects';

it('gives each project a colour and repeats them after the third', () => {
  expect([0, 1, 2, 3].map(projectTone)).toEqual(['pale', 'navy', 'sky', 'pale']);
});
