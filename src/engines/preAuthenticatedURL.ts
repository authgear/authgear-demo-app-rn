import authgear, {
  CancelError,
  WebKitWebViewUIImplementation,
} from '@authgear/react-native';
import { redirectURI } from '../App';
import { WebApp } from '../providers/types';

// Opens the web app in an in-app web view, signed in with the current session.
export async function openWebApp(webApp: WebApp): Promise<void> {
  const url = await authgear.makePreAuthenticatedURL({
    webApplicationClientID: webApp.clientID,
    webApplicationURI: webApp.url,
  });
  const ui = new WebKitWebViewUIImplementation({
    ios: { navigationBarButtonTintColor: 0xff000000 },
    android: { actionBarButtonTintColor: 0xff000000 },
  });
  try {
    // The web app never navigates to redirectURI, so this settles only when
    // the user closes the web view.
    await ui.openAuthorizationURL({
      url,
      redirectURI,
      shareCookiesWithDeviceBrowser: true,
    });
  } catch (e: unknown) {
    if (e instanceof CancelError) {
      return;
    }
    throw e;
  }
}

export function webAppHost(webApp: WebApp): string {
  const match = /^https?:\/\/([^/?#]+)/i.exec(webApp.url);
  return match?.[1] ?? webApp.url;
}
