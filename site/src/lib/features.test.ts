import { describe, expect, it } from 'vitest';
import { isOn } from './features';

describe('a feature switch', () => {
  it('is on only when it says so', () => {
    expect(isOn({ CONTACT_ENABLED: 'true' }, 'CONTACT_ENABLED')).toBe(true);
    for (const setting of [undefined, '', ' ', 'false']) {
      expect(isOn({ CONTACT_ENABLED: setting }, 'CONTACT_ENABLED')).toBe(false);
    }
  });

  it.each(['yes', 'TRUE', '1'])('rejects the unclear setting %s', (setting) => {
    expect(() => isOn({ CONTACT_ENABLED: setting }, 'CONTACT_ENABLED')).toThrow(
      'must be true or false',
    );
  });
});
