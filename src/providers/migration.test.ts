import { legacyConfigToProvider, normalizeStoredProvider } from './migration';
import { AUTHGEAR_DEMO_PROVIDER_ID } from './store';
import { AuthgearProvider, OIDCProvider } from './types';

describe('legacyConfigToProvider', () => {
  it('maps a legacy config onto the demo provider id', () => {
    const provider = legacyConfigToProvider({
      clientID: 'legacy-client',
      endpoint: 'https://legacy.example.com',
      explicitColorScheme: null,
      useTransientTokenStorage: true,
      shareSessionWithSystemBrowser: false,
      useWebkitWebView: false,
      allowFallbackToPasscodeInBiometric: true,
    });
    expect(provider.id).toBe(AUTHGEAR_DEMO_PROVIDER_ID);
    expect(provider.kind).toBe('authgear');
    expect(provider.clientID).toBe('legacy-client');
    expect(provider.useTransientTokenStorage).toBe(true);
    expect(provider.allowFallbackToPasscodeInBiometric).toBe(true);
    expect(provider.uiImplementation).toBe('asWebAuthenticationSession');
    expect(provider.customWebViewNavBarColor).toBe('#f9fafb');
    expect(provider.preAuthenticatedURLEnabled).toBe(false);
    expect(provider.webApps).toEqual([]);
    expect(provider.deleteAccountEnabled).toBe(true);
  });

  it('maps useWebkitWebView to the webkitWebView option', () => {
    const provider = legacyConfigToProvider({
      clientID: 'c',
      endpoint: 'https://e.example.com',
      useWebkitWebView: true,
    });
    expect(provider.uiImplementation).toBe('webkitWebView');
  });

  it('applies defaults for missing optional fields', () => {
    const provider = legacyConfigToProvider({
      clientID: 'c',
      endpoint: 'https://e.example.com',
    } as any);
    expect(provider.useTransientTokenStorage).toBe(false);
    expect(provider.explicitColorScheme).toBeNull();
    expect(provider.uiImplementation).toBe('asWebAuthenticationSession');
  });
});

describe('normalizeStoredProvider', () => {
  const base = {
    id: 'p1',
    kind: 'authgear' as const,
    name: 'Test',
    clientID: 'c',
    endpoint: 'https://e.example.com',
    explicitColorScheme: null,
    useTransientTokenStorage: false,
    shareSessionWithSystemBrowser: false,
    allowFallbackToPasscodeInBiometric: false,
  };

  it('converts a stored useWebkitWebView boolean into uiImplementation', () => {
    const stored = { ...base, useWebkitWebView: true };
    const normalized = normalizeStoredProvider(
      stored as unknown as AuthgearProvider
    ) as AuthgearProvider;
    expect(normalized.uiImplementation).toBe('webkitWebView');
    expect('useWebkitWebView' in normalized).toBe(false);

    const storedFalse = { ...base, useWebkitWebView: false };
    const normalizedFalse = normalizeStoredProvider(
      storedFalse as unknown as AuthgearProvider
    ) as AuthgearProvider;
    expect(normalizedFalse.uiImplementation).toBe('asWebAuthenticationSession');
  });

  it('fills in a default nav bar color when missing', () => {
    const stored = { ...base, uiImplementation: 'customWebView' };
    const normalized = normalizeStoredProvider(
      stored as unknown as AuthgearProvider
    ) as AuthgearProvider;
    expect(normalized.uiImplementation).toBe('customWebView');
    expect(normalized.customWebViewNavBarColor).toBe('#f9fafb');
  });

  it('leaves a fully populated provider untouched', () => {
    const provider: AuthgearProvider = {
      ...base,
      uiImplementation: 'customWebView',
      customWebViewNavBarColor: '#123456',
      preAuthenticatedURLEnabled: true,
      webApps: [
        {
          id: 'w1',
          name: 'Web',
          clientID: 'wc',
          url: 'https://web.example.com/',
          openInSafari: true,
        },
      ],
      deleteAccountEnabled: false,
    };
    expect(normalizeStoredProvider(provider)).toBe(provider);
  });

  it('fills in openInSafari on web apps stored without it', () => {
    const stored = {
      ...base,
      uiImplementation: 'webkitWebView',
      customWebViewNavBarColor: '#123456',
      preAuthenticatedURLEnabled: true,
      webApps: [
        {
          id: 'w1',
          name: 'Web',
          clientID: 'wc',
          url: 'https://web.example.com/',
        },
      ],
    };
    const normalized = normalizeStoredProvider(
      stored as unknown as AuthgearProvider
    ) as AuthgearProvider;
    expect(normalized.webApps[0].openInSafari).toBe(false);
  });

  it('fills in pre-authenticated URL defaults when missing', () => {
    const stored = {
      ...base,
      uiImplementation: 'webkitWebView',
      customWebViewNavBarColor: '#123456',
    };
    const normalized = normalizeStoredProvider(
      stored as unknown as AuthgearProvider
    ) as AuthgearProvider;
    expect(normalized.preAuthenticatedURLEnabled).toBe(false);
    expect(normalized.webApps).toEqual([]);
    expect(normalized.uiImplementation).toBe('webkitWebView');
  });

  it('turns on Delete account only for the built-in provider when missing', () => {
    const stored = {
      ...base,
      uiImplementation: 'webkitWebView',
      customWebViewNavBarColor: '#123456',
      preAuthenticatedURLEnabled: false,
      webApps: [],
    };
    const other = normalizeStoredProvider(
      stored as unknown as AuthgearProvider
    ) as AuthgearProvider;
    expect(other.deleteAccountEnabled).toBe(false);
    const builtIn = normalizeStoredProvider({
      ...stored,
      id: AUTHGEAR_DEMO_PROVIDER_ID,
    } as unknown as AuthgearProvider) as AuthgearProvider;
    expect(builtIn.deleteAccountEnabled).toBe(true);
  });

  it('leaves OIDC providers untouched', () => {
    const oidc: OIDCProvider = {
      id: 'o1',
      kind: 'oidc',
      name: 'OIDC',
      issuer: 'https://issuer.example.com',
      clientID: 'c',
      scopes: ['openid'],
    };
    expect(normalizeStoredProvider(oidc)).toBe(oidc);
  });
});
