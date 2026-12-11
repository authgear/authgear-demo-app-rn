import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Appbar,
  Button,
  Chip,
  TextInput,
  RadioButton,
  SegmentedButtons,
  Switch,
  Text,
  Icon,
  IconButton,
  MD2Theme,
  useTheme,
} from 'react-native-paper';
import Clipboard from '@react-native-clipboard/clipboard';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList, redirectURI } from '../App';
import { useProviders } from '../context/ProvidersProvider';
import {
  AuthgearProvider,
  DEFAULT_CUSTOM_WEBVIEW_NAV_BAR_COLOR,
  OIDCProvider,
  Provider,
  UIImplementationOption,
  WebApp,
  isAuthgearProvider,
  isOIDCProvider,
} from '../providers/types';
import { isValidHexColor } from '../util/color';
import { AUTHGEAR_DEMO_PROVIDER_ID } from '../providers/store';
import { randomId } from '../util/id';
import { parseScopes, serializeScopes } from '../util/scopes';
import { isAutoFilledName } from '../util/displayName';
import { OIDC_REDIRECT_URL } from '../engines/oidc';
import ShowError from '../ShowError';
import { providerPresets, ProviderPreset } from '../providers/presets';
import { webAppHost } from '../engines/preAuthenticatedURL';
import WebAppEditor from './WebAppEditor';

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { padding: 16 },
  field: { marginVertical: 8 },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 10,
  },
  radioSection: { marginVertical: 10 },
  redirectBox: { marginTop: 12, marginBottom: 4 },
  redirectRow: { flexDirection: 'row', alignItems: 'center' },
  redirectValue: { flex: 1, fontFamily: 'Courier', fontSize: 13 },
  hint: { fontSize: 12 },
  saveButton: { marginTop: 24 },
  deleteButton: { marginTop: 12 },
  presetLabel: { marginTop: 8, marginBottom: 4 },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  presetChip: { marginRight: 8, marginBottom: 8 },
  webAppList: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 8,
  },
  webAppRow: {
    minHeight: 56,
    paddingVertical: 6,
    paddingLeft: 12,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  webAppRowText: { flex: 1, minWidth: 0 },
  webAppName: { fontSize: 16 },
  webAppHost: { fontSize: 13 },
  addWebAppRow: {
    minHeight: 48,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addWebAppText: { fontSize: 15, fontWeight: '600' },
});

type Props = NativeStackScreenProps<RootStackParamList, 'AddEditProvider'>;

const AddEditProviderScreen: React.FC<Props> = ({ navigation, route }) => {
  const theme = useTheme<MD2Theme>();
  const { providers, addOrUpdate, remove } = useProviders();

  const editingId = route.params?.providerId;
  const existing = useMemo(
    () => providers.find((p) => p.id === editingId),
    [providers, editingId]
  );
  const isDemo = editingId === AUTHGEAR_DEMO_PROVIDER_ID;

  const [kind, setKind] = useState<'authgear' | 'oidc'>(
    existing?.kind ?? 'authgear'
  );
  const [name, setName] = useState<string>(existing?.name ?? '');
  // Tracks the last preset-provided name so switching presets updates the
  // display name — unless the user has typed their own custom name.
  const [presetName, setPresetName] = useState<string | null>(null);

  // Authgear fields
  const authgearExisting =
    existing != null && isAuthgearProvider(existing) ? existing : null;
  const [clientID, setClientID] = useState<string>(
    existing?.kind === 'oidc'
      ? existing.clientID
      : authgearExisting?.clientID ?? ''
  );
  const [endpoint, setEndpoint] = useState<string>(
    authgearExisting?.endpoint ?? ''
  );
  const [useTransient, setUseTransient] = useState<boolean>(
    authgearExisting?.useTransientTokenStorage ?? false
  );
  const [shareSSO, setShareSSO] = useState<boolean>(
    authgearExisting?.shareSessionWithSystemBrowser ?? false
  );
  const [uiImplementation, setUIImplementation] =
    useState<UIImplementationOption>(
      authgearExisting?.uiImplementation ?? 'asWebAuthenticationSession'
    );
  const [navBarColor, setNavBarColor] = useState<string>(
    authgearExisting?.customWebViewNavBarColor ??
      DEFAULT_CUSTOM_WEBVIEW_NAV_BAR_COLOR
  );
  const [allowPasscode, setAllowPasscode] = useState<boolean>(
    authgearExisting?.allowFallbackToPasscodeInBiometric ?? false
  );
  const [deleteAccountEnabled, setDeleteAccountEnabled] = useState<boolean>(
    authgearExisting?.deleteAccountEnabled ?? false
  );
  const [preAuthEnabled, setPreAuthEnabled] = useState<boolean>(
    authgearExisting?.preAuthenticatedURLEnabled ?? false
  );
  const [webApps, setWebApps] = useState<WebApp[]>(
    authgearExisting?.webApps ?? []
  );
  // undefined: editor closed. null: adding a new web app.
  const [editingWebApp, setEditingWebApp] = useState<WebApp | null | undefined>(
    undefined
  );

  const onSaveWebApp = (webApp: WebApp) => {
    setWebApps((list) =>
      list.some((w) => w.id === webApp.id)
        ? list.map((w) => (w.id === webApp.id ? webApp : w))
        : [...list, webApp]
    );
    setEditingWebApp(undefined);
  };

  const onDeleteWebApp = (id: string) => {
    setWebApps((list) => list.filter((w) => w.id !== id));
    setEditingWebApp(undefined);
  };

  // OIDC fields
  const oidcExisting =
    existing != null && isOIDCProvider(existing) ? existing : null;
  const [issuer, setIssuer] = useState<string>(oidcExisting?.issuer ?? '');
  const [scopesText, setScopesText] = useState<string>(
    serializeScopes(oidcExisting?.scopes ?? ['openid', 'profile', 'email'])
  );

  const onSave = () => {
    const id = existing?.id ?? randomId();
    let provider: Provider;
    if (kind === 'authgear') {
      if (clientID.trim() === '' || endpoint.trim() === '') {
        ShowError(new Error('Client ID and endpoint are required.'));
        return;
      }
      if (
        uiImplementation === 'customWebView' &&
        !isValidHexColor(navBarColor.trim())
      ) {
        ShowError(
          new Error('Nav bar color must be a 6-digit hex color like #f9fafb.')
        );
        return;
      }
      const authgear: AuthgearProvider = {
        id,
        kind: 'authgear',
        name: name.trim() || 'Authgear',
        clientID: clientID.trim(),
        endpoint: endpoint.trim(),
        explicitColorScheme: authgearExisting?.explicitColorScheme ?? null,
        useTransientTokenStorage: useTransient,
        shareSessionWithSystemBrowser: shareSSO,
        uiImplementation,
        customWebViewNavBarColor: navBarColor.trim(),
        allowFallbackToPasscodeInBiometric: allowPasscode,
        deleteAccountEnabled,
        preAuthenticatedURLEnabled: preAuthEnabled,
        webApps,
      };
      provider = authgear;
    } else {
      if (issuer.trim() === '' || clientID.trim() === '') {
        ShowError(new Error('Issuer and client ID are required.'));
        return;
      }
      const normalizedIssuer = issuer.trim().replace(/\/+$/, '');
      if (!/^https?:\/\//i.test(normalizedIssuer)) {
        ShowError(
          new Error(
            'Issuer must be a valid URL starting with http:// or https://'
          )
        );
        return;
      }
      const oidc: OIDCProvider = {
        id,
        kind: 'oidc',
        name: name.trim() || 'OIDC provider',
        issuer: normalizedIssuer,
        clientID: clientID.trim(),
        scopes: parseScopes(scopesText),
      };
      provider = oidc;
    }
    addOrUpdate(provider)
      .then(() => navigation.goBack())
      .catch((e) => ShowError(e));
  };

  const onChangeKind = (v: 'authgear' | 'oidc') => {
    setKind(v);
    // Clear an auto-filled preset name when switching tabs so a stale name
    // (e.g. "Okta" left over from the OIDC tab) doesn't linger. A name the
    // user typed themselves is preserved.
    if (isAutoFilledName(name, presetName)) {
      setName('');
      setPresetName(null);
    }
  };

  const applyPreset = (preset: ProviderPreset) => {
    // Fill the name from the preset unless the user typed a custom one.
    if (isAutoFilledName(name, presetName)) {
      setName(preset.label);
      setPresetName(preset.label);
    }
    setIssuer(preset.issuerTemplate);
    setScopesText(serializeScopes(preset.defaultScopes));
  };

  const onDelete = () => {
    if (editingId == null) {
      return;
    }
    remove(editingId)
      .then(() => navigation.goBack())
      .catch((e) => ShowError(e));
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title={existing ? 'Edit provider' : 'Add provider'} />
      </Appbar.Header>
      <ScrollView contentContainerStyle={styles.content}>
        {!isDemo ? (
          <SegmentedButtons
            value={kind}
            onValueChange={(v) => onChangeKind(v as 'authgear' | 'oidc')}
            buttons={[
              { value: 'oidc', label: 'Generic OIDC' },
              { value: 'authgear', label: 'Authgear' },
            ]}
          />
        ) : null}

        <TextInput
          style={styles.field}
          mode="outlined"
          label="Display name"
          value={name}
          onChangeText={setName}
          autoCapitalize="none"
        />

        {kind === 'authgear' ? (
          <>
            <TextInput
              style={styles.field}
              mode="outlined"
              label="Client ID"
              value={clientID}
              onChangeText={setClientID}
              autoCapitalize="none"
            />
            <TextInput
              style={styles.field}
              mode="outlined"
              label="Authgear Endpoint"
              value={endpoint}
              onChangeText={setEndpoint}
              autoCapitalize="none"
            />
            <View style={styles.toggleRow}>
              <Text>Transient token storage</Text>
              <Switch value={useTransient} onValueChange={setUseTransient} />
            </View>
            <View style={styles.toggleRow}>
              <Text>Share session with system browser</Text>
              <Switch value={shareSSO} onValueChange={setShareSSO} />
            </View>
            <View style={styles.toggleRow}>
              <Text>Pre-authenticated URL</Text>
              <Switch
                value={preAuthEnabled}
                onValueChange={setPreAuthEnabled}
              />
            </View>
            {preAuthEnabled ? (
              <>
                <View
                  style={[
                    styles.webAppList,
                    {
                      borderColor: theme.colors.disabled,
                      backgroundColor: theme.colors.surface,
                    },
                  ]}
                >
                  {webApps.map((webApp) => (
                    <Pressable
                      key={webApp.id}
                      accessibilityRole="button"
                      style={[
                        styles.webAppRow,
                        {
                          borderBottomColor: theme.colors.disabled,
                          borderBottomWidth: StyleSheet.hairlineWidth,
                        },
                      ]}
                      onPress={() => setEditingWebApp(webApp)}
                    >
                      <View style={styles.webAppRowText}>
                        <Text style={styles.webAppName}>{webApp.name}</Text>
                        <Text
                          style={[
                            styles.webAppHost,
                            { color: theme.colors.disabled },
                          ]}
                          numberOfLines={1}
                        >
                          {webApp.openInSafari
                            ? `${webAppHost(webApp)} · Safari`
                            : webAppHost(webApp)}
                        </Text>
                      </View>
                      <Icon
                        source="chevron-right"
                        size={20}
                        color={theme.colors.disabled}
                      />
                    </Pressable>
                  ))}
                  <Pressable
                    accessibilityRole="button"
                    style={styles.addWebAppRow}
                    onPress={() => setEditingWebApp(null)}
                  >
                    <Icon
                      source="plus"
                      size={20}
                      color={theme.colors.primary}
                    />
                    <Text
                      style={[
                        styles.addWebAppText,
                        { color: theme.colors.primary },
                      ]}
                    >
                      Add web app
                    </Text>
                  </Pressable>
                </View>
                <Text style={{ ...styles.hint, color: theme.colors.disabled }}>
                  Each web app opens already signed in. Takes effect at your
                  next sign-in.
                </Text>
              </>
            ) : null}
            <View style={styles.radioSection}>
              <Text>Authentication UI</Text>
              <RadioButton.Group
                value={uiImplementation}
                onValueChange={(v) =>
                  setUIImplementation(v as UIImplementationOption)
                }
              >
                <RadioButton.Item
                  label="ASWebAuthenticationSession"
                  value="asWebAuthenticationSession"
                />
                <RadioButton.Item
                  label="Webkit Webview"
                  value="webkitWebView"
                />
                <RadioButton.Item
                  label="Custom Webview"
                  value="customWebView"
                />
              </RadioButton.Group>
              {uiImplementation === 'customWebView' ? (
                <TextInput
                  style={styles.field}
                  mode="outlined"
                  label="Nav bar color"
                  value={navBarColor}
                  onChangeText={setNavBarColor}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder={DEFAULT_CUSTOM_WEBVIEW_NAV_BAR_COLOR}
                />
              ) : null}
            </View>
            <View style={styles.toggleRow}>
              <Text>Allow passcode fallback in biometric</Text>
              <Switch value={allowPasscode} onValueChange={setAllowPasscode} />
            </View>
            <View style={styles.toggleRow}>
              <Text>Delete account button</Text>
              <Switch
                value={deleteAccountEnabled}
                onValueChange={setDeleteAccountEnabled}
              />
            </View>
            <View style={styles.redirectBox}>
              <Text style={{ ...styles.hint, color: theme.colors.disabled }}>
                Register this redirect URI in your Authgear app:
              </Text>
              <View style={styles.redirectRow}>
                <Text style={styles.redirectValue}>{redirectURI}</Text>
                <IconButton
                  icon="content-copy"
                  size={18}
                  onPress={() => Clipboard.setString(redirectURI)}
                />
              </View>
            </View>
          </>
        ) : (
          <>
            {existing == null ? (
              <>
                <Text
                  style={{
                    ...styles.presetLabel,
                    color: theme.colors.disabled,
                  }}
                >
                  Start from a preset:
                </Text>
                <View style={styles.presetRow}>
                  {providerPresets.map((preset) => (
                    <Chip
                      key={preset.key}
                      style={styles.presetChip}
                      onPress={() => applyPreset(preset)}
                    >
                      {preset.label}
                    </Chip>
                  ))}
                </View>
              </>
            ) : null}
            <TextInput
              style={styles.field}
              mode="outlined"
              label="Issuer URL"
              value={issuer}
              onChangeText={setIssuer}
              autoCapitalize="none"
              placeholder="https://example.okta.com"
            />
            <TextInput
              style={styles.field}
              mode="outlined"
              label="Client ID"
              value={clientID}
              onChangeText={setClientID}
              autoCapitalize="none"
            />
            <TextInput
              style={styles.field}
              mode="outlined"
              label="Scopes (space separated)"
              value={scopesText}
              onChangeText={setScopesText}
              autoCapitalize="none"
            />
            <View style={styles.redirectBox}>
              <Text style={{ ...styles.hint, color: theme.colors.disabled }}>
                Register this redirect URI in your provider:
              </Text>
              <View style={styles.redirectRow}>
                <Text style={styles.redirectValue}>{OIDC_REDIRECT_URL}</Text>
                <IconButton
                  icon="content-copy"
                  size={18}
                  onPress={() => Clipboard.setString(OIDC_REDIRECT_URL)}
                />
              </View>
            </View>
          </>
        )}

        <Button mode="contained" style={styles.saveButton} onPress={onSave}>
          Save
        </Button>
        {existing != null && !isDemo ? (
          <Button
            mode="outlined"
            style={styles.deleteButton}
            textColor={theme.colors.error}
            onPress={onDelete}
          >
            Delete provider
          </Button>
        ) : null}
      </ScrollView>
      <WebAppEditor
        webApp={editingWebApp}
        onSave={onSaveWebApp}
        onDelete={onDeleteWebApp}
        onDismiss={() => setEditingWebApp(undefined)}
      />
    </SafeAreaView>
  );
};

export default AddEditProviderScreen;
