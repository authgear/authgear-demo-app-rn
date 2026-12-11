import { Linking } from 'react-native';
import authgear, {
  CancelError,
  WebKitWebViewUIImplementation,
} from '@authgear/react-native';
import { redirectURI } from '../App';
import { WebApp } from '../providers/types';
import { displayHost } from '../util/url';

// Opens the web app signed in with the current session, in an in-app web view
// or in Safari.
// onWillOpen is called just before the web app is shown.
export async function openWebApp(
  webApp: WebApp,
  onWillOpen?: () => void,
): Promise<void> {
  const url = await authgear.makePreAuthenticatedURL({
    webApplicationClientID: webApp.clientID,
    webApplicationURI: webApp.url,
  });
  onWillOpen?.();
  if (webApp.openInSafari) {
    await Linking.openURL(url);
    return;
  }
  const ui = new WebKitWebViewUIImplementation({
    // iOS picks the button colour for light and dark mode.
    ios: {},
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
  return displayHost(webApp.url);
}
