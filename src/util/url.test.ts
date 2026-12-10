import { displayHost } from './url';

describe('displayHost', () => {
  it('drops the scheme, path and trailing slash', () => {
    expect(displayHost('https://example.authgear.cloud/')).toBe(
      'example.authgear.cloud'
    );
    expect(displayHost('http://localhost:3000/app?x=1')).toBe('localhost:3000');
  });

  it('returns other strings as given', () => {
    expect(displayHost('not a url')).toBe('not a url');
  });
});
