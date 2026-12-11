import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Dialog,
  Icon,
  IconButton,
  MD2Theme,
  Text,
  useTheme,
} from 'react-native-paper';
import { getBiometricOptions, RootStackParamList } from '../App';
import { useProviders } from '../context/ProvidersProvider';
import ShowError from '../ShowError';
import AppDialog from '../AppDialog';
import BottomSheet from '../BottomSheet';
import ScreenHero, {
  HERO_COLOR,
  HERO_OVERLAP,
  HERO_TEXT_SECONDARY,
} from '../ScreenHero';
import { displayHost } from '../util/url';
import { openWebApp, webAppHost } from '../engines/preAuthenticatedURL';
import { WebApp } from '../providers/types';
import authgear, { Page, UserInfo } from '@authgear/react-native';
import LoadingSpinner from '../LoadingSpinner';
import { redirectURI, wechatRedirectURI } from '../App';
import { useUser } from '../context/UserProvider';

const ERROR_COLOR = '#B00020';

// Tints for the web app tiles, cycled by position.
const TILE_TINTS = [
  { light: '#FFF0E6', dark: 'rgba(194, 65, 12, 0.25)', ink: '#C2410C' },
  { light: '#E7F6EC', dark: 'rgba(30, 123, 60, 0.25)', ink: '#1E7B3C' },
  { light: '#F1EAFE', dark: 'rgba(112, 72, 232, 0.25)', ink: '#6741D9' },
  { light: '#EAF5FF', dark: 'rgba(10, 108, 194, 0.25)', ink: '#0A6CC2' },
];

const styles = StyleSheet.create({
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 16,
    paddingRight: 14,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileText: { flex: 1, minWidth: 0, gap: 4 },
  welcome: { color: HERO_TEXT_SECONDARY, fontSize: 14 },
  displayName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 26,
  },
  userID: { color: HERO_TEXT_SECONDARY, fontSize: 12, fontFamily: 'Menlo' },
  body: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 18,
  },
  card: {
    borderRadius: 18,
    shadowColor: '#102440',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  webAppsCard: { padding: 14, paddingTop: 16 },
  // The web apps card overlaps the bottom of the hero.
  bodyOverlap: { marginTop: -HERO_OVERLAP },
  bodyBelow: { paddingTop: 20 },
  sectionLabel: {
    marginLeft: 4,
    marginBottom: 8,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  // Shrink a little so that a tap shows in screen recordings.
  tilePressed: { transform: [{ scale: 0.97 }] },
  tileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileName: { fontSize: 16, fontWeight: '600' },
  tileHost: { fontSize: 12 },
  list: { overflow: 'hidden' },
  row: {
    minHeight: 50,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { flex: 1, fontSize: 16 },
  rowTrailing: { fontSize: 14 },
  dangerButton: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  dangerText: { color: ERROR_COLOR, fontSize: 16, fontWeight: '600' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sheetHeaderIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetTitle: { fontSize: 20, fontWeight: '600' },
  sheetSubtitle: { fontSize: 13 },
  configRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 16,
    paddingVertical: 11,
  },
  configKey: { fontSize: 15, flexShrink: 0 },
  configValue: { fontSize: 15, flexShrink: 1, textAlign: 'right' },
  configValueMono: { fontSize: 13, fontFamily: 'Menlo' },
  sheetButtons: { flexDirection: 'row', gap: 10 },
  // flex: 1 shares a row; a button alone in the sheet's column would collapse.
  sheetButton: { flex: 1, borderRadius: 14 },
  sheetSoloButton: { borderRadius: 14 },
  sheetButtonContent: { minHeight: 50 },
  sheetIconCircle: {
    alignSelf: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetCenter: { alignItems: 'center', gap: 6 },
  authTime: { fontSize: 28, fontWeight: '700' },
  sheetBody: { fontSize: 15, lineHeight: 22, textAlign: 'center' },
  sheetMono: { fontSize: 12, fontFamily: 'Menlo' },
  dialogText: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
});

type UserPanelScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'UserPanel'
>;

const UserPanelScreen: React.FC<UserPanelScreenProps> = (props) => {
  const navigation = props.navigation;
  const theme = useTheme<MD2Theme>();
  const { activeAuthgearProvider } = useProviders();
  const user = useUser();
  const insets = useSafeAreaInsets();

  const [infoDialogVisible, setInfoDialogVisible] = useState(false);
  const [authTimeDialogVisible, setAuthTimeDialogVisible] = useState(false);
  const [disableBiometricDialogVisible, setDisableBiometricDialogVisible] =
    useState(false);
  const [reauthDialogVisible, setReauthDialogVisible] = useState(false);
  const [reauthSuccessDialogVisible, setReauthSuccessDialogVisible] =
    useState(false);
  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [dispatchAction, setDispatchAction] = useState<(() => void) | null>(
    null
  );
  // Without a session, return to the provider's sign-in screen, keeping the
  // provider list underneath it.
  const activeProviderID = activeAuthgearProvider?.id;
  const backToSignIn = useCallback(() => {
    if (activeProviderID == null) {
      navigation.replace('ProviderList');
      return;
    }
    navigation.replace('AuthgearLogin', { providerId: activeProviderID });
  }, [activeProviderID, navigation]);

  const [userInfo, setUserInfo] = useState<UserInfo | null>(
    props.route.params?.userInfo ?? null
  );

  useEffect(() => {
    if (user.sessionState !== 'AUTHENTICATED') {
      setDispatchAction(() => backToSignIn);
    }
  }, [backToSignIn, user.sessionState]);

  const updateUserInfo = useCallback(async () => {
    setLoading(true);
    try {
      const result = await authgear.fetchUserInfo();
      setUserInfo(result);
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (loading) {
      return;
    }

    if (dispatchAction == null) {
      return;
    }

    // Give buffer time for spinner to disappear
    setTimeout(dispatchAction, 100);
    setDispatchAction(null);
  }, [dispatchAction, loading]);

  useEffect(() => {
    if (userInfo == null) {
      updateUserInfo().catch((e) => {
        ShowError(e);
        setDispatchAction(() => backToSignIn);
      });
    }
  }, [backToSignIn, updateUserInfo, userInfo]);

  const userDisplayName = useMemo(() => {
    if (userInfo == null) {
      return;
    }

    if (userInfo.isAnonymous) {
      return 'Guest';
    }
    if (userInfo.name != null) {
      return userInfo.name;
    }
    if (userInfo.nickname != null) {
      return userInfo.nickname;
    }
    if (userInfo.preferredUsername != null) {
      return userInfo.preferredUsername;
    }
    if (
      userInfo.givenName != null &&
      userInfo.middleName != null &&
      userInfo.familyName != null
    ) {
      return (
        userInfo.givenName +
        ' ' +
        userInfo.middleName +
        ' ' +
        userInfo.familyName
      );
    }
    if (userInfo.givenName != null && userInfo.familyName != null) {
      return userInfo.givenName + ' ' + userInfo.familyName;
    }
    if (userInfo.givenName != null) {
      return userInfo.givenName;
    }
    if (userInfo.familyName != null) {
      return userInfo.familyName;
    }
    if (userInfo.email != null) {
      return userInfo.email;
    }
    if (userInfo.phoneNumber != null) {
      return userInfo.phoneNumber;
    }
  }, [userInfo]);

  const onPressUserInfoButton = useCallback(() => {
    async function navigateToUserInfoScreen() {
      setLoading(true);
      try {
        const result = await updateUserInfo();
        setDispatchAction(
          () => () => navigation.navigate('UserInfo', { userInfo: result })
        );
      } finally {
        setLoading(false);
      }
    }

    navigateToUserInfoScreen().catch((e) => {
      ShowError(e);
      setDispatchAction(() => backToSignIn);
    });
  }, [backToSignIn, navigation, updateUserInfo]);

  const onPressUserSettingsButton = useCallback(() => {
    async function userSettings() {
      setLoading(true);
      try {
        await authgear.open(Page.Settings, {
          colorScheme: activeAuthgearProvider?.explicitColorScheme ?? undefined,
          wechatRedirectURI,
        });
      } finally {
        try {
          await updateUserInfo();
        } catch (e) {
          ShowError(e);
        } finally {
          setLoading(false);
        }
      }
    }

    userSettings().catch((e) => {
      ShowError(e);
    });
  }, [activeAuthgearProvider?.explicitColorScheme, updateUserInfo]);

  const onPressChangePasswordButton = useCallback(() => {
    async function changePassword() {
      setLoading(true);
      try {
        await authgear.changePassword({
          redirectURI,
          colorScheme: activeAuthgearProvider?.explicitColorScheme ?? undefined,
          wechatRedirectURI,
        });
      } finally {
        setLoading(false);
      }
    }

    changePassword().catch((e) => {
      ShowError(e);
    });
  }, [activeAuthgearProvider?.explicitColorScheme]);

  // Opens Authgear's delete account page. On success the SDK clears the
  // session, which returns to the sign-in screen.
  const onPressDeleteAccountButton = useCallback(() => {
    async function deleteAccount() {
      setLoading(true);
      try {
        await authgear.deleteAccount({
          redirectURI,
          colorScheme: activeAuthgearProvider?.explicitColorScheme ?? undefined,
          wechatRedirectURI,
        });
      } finally {
        setLoading(false);
      }
    }

    deleteAccount().catch((e) => {
      ShowError(e);
    });
  }, [activeAuthgearProvider?.explicitColorScheme]);

  const onPressEnableBiometricButton = useCallback(() => {
    async function enableBiometric() {
      setLoading(true);
      try {
        const biometricOptions = getBiometricOptions({
          forEnableBiometric: true,
          allowFallbackToPasscode:
            activeAuthgearProvider?.allowFallbackToPasscodeInBiometric ?? false,
        });

        await authgear.checkBiometricSupported(biometricOptions);
        await authgear.enableBiometric(biometricOptions);
      } finally {
        setLoading(false);
        user.updateState(authgear);
      }
    }

    enableBiometric().catch((e) => {
      ShowError(e);
    });
  }, [activeAuthgearProvider?.allowFallbackToPasscodeInBiometric, user]);

  const onDisableBiometric = useCallback(() => {
    async function disableBiometric() {
      setDisableBiometricDialogVisible(false);
      setLoading(true);
      try {
        await authgear.disableBiometric();
      } finally {
        setLoading(false);
        user.updateState(authgear);
      }
    }

    disableBiometric().catch((e) => {
      ShowError(e);
    });
  }, [user]);

  const onPressPromoteUserButton = useCallback(() => {
    async function promoteUser() {
      setLoading(true);
      try {
        const result = await authgear.promoteAnonymousUser({
          redirectURI,
          wechatRedirectURI,
          colorScheme: activeAuthgearProvider?.explicitColorScheme ?? undefined,
        });
        setUserInfo(result.userInfo);
      } finally {
        setLoading(false);
      }
    }

    promoteUser().catch((e) => {
      ShowError(e);
    });
  }, [activeAuthgearProvider?.explicitColorScheme, setUserInfo]);

  const onReauthenticate = useCallback(() => {
    async function reauth() {
      setReauthDialogVisible(false);
      setLoading(true);
      try {
        await authgear.refreshIDToken();
        if (!authgear.canReauthenticate()) {
          throw new Error(
            'canReauthenticate() returns false for the current user'
          );
        }

        const biometricOptions = getBiometricOptions({
          forEnableBiometric: false,
          allowFallbackToPasscode:
            activeAuthgearProvider?.allowFallbackToPasscodeInBiometric ?? false,
        });

        const result = await authgear.reauthenticate(
          {
            redirectURI,
            colorScheme:
              activeAuthgearProvider?.explicitColorScheme ?? undefined,
            wechatRedirectURI,
          },
          biometricOptions
        );
        setUserInfo(result.userInfo);
        setReauthSuccessDialogVisible(true);
      } finally {
        setLoading(false);
      }
    }

    reauth().catch((e) => {
      ShowError(e);
    });
  }, [
    activeAuthgearProvider?.allowFallbackToPasscodeInBiometric,
    activeAuthgearProvider?.explicitColorScheme,
  ]);

  const onLogout = useCallback(() => {
    async function logout() {
      setLogoutDialogVisible(false);
      setLoading(true);
      try {
        await authgear.logout();
      } finally {
        setLoading(false);
      }
    }

    logout().catch((e) => {
      ShowError(e);
    });
  }, []);

  // The tapped tile stays highlighted until the web app covers the screen,
  // so that a screen recording shows which one was opened.
  const [openingWebAppID, setOpeningWebAppID] = useState<string | null>(null);
  const onOpenWebApp = useCallback((webApp: WebApp) => {
    setOpeningWebAppID(webApp.id);
    openWebApp(webApp, () => {
      setTimeout(() => setOpeningWebAppID(null), 600);
    }).catch((e) => {
      setOpeningWebAppID(null);
      ShowError(e);
    });
  }, []);

  const onReauthenticateFromAuthTime = useCallback(() => {
    setAuthTimeDialogVisible(false);
    // Let the sheet finish closing before presenting the authentication UI.
    setTimeout(onReauthenticate, 400);
  }, [onReauthenticate]);

  const isDark = theme.dark;
  const logoutTint = isDark ? 'rgba(176, 0, 32, 0.25)' : '#FDECEE';
  const iconTint = isDark ? 'rgba(10, 108, 194, 0.25)' : '#EAF5FF';
  const iconInk = isDark ? '#7CC0FF' : HERO_COLOR;
  const separatorColor = isDark ? 'rgba(255, 255, 255, 0.08)' : '#EEF0F3';
  const secondaryText = theme.colors.disabled;
  const pressedTileColor = isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(0, 0, 0, 0.05)';
  const cardStyle = [styles.card, { backgroundColor: theme.colors.surface }];

  const showWebApps =
    activeAuthgearProvider?.preAuthenticatedURLEnabled === true &&
    activeAuthgearProvider.webApps.length > 0;

  const authTime = authgear.getAuthTime();

  const renderRow = (opts: {
    icon: string;
    label: string;
    onPress: () => void;
    trailing?: string;
    last?: boolean;
  }) => (
    <TouchableOpacity
      key={opts.label}
      accessibilityRole="button"
      style={[
        styles.row,
        opts.last
          ? null
          : {
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: separatorColor,
            },
      ]}
      onPress={opts.onPress}
    >
      <View style={[styles.rowIcon, { backgroundColor: iconTint }]}>
        <Icon source={opts.icon} size={19} color={iconInk} />
      </View>
      <Text style={styles.rowLabel}>{opts.label}</Text>
      {opts.trailing != null ? (
        <Text style={[styles.rowTrailing, { color: secondaryText }]}>
          {opts.trailing}
        </Text>
      ) : null}
      <Icon source="chevron-right" size={18} color={secondaryText} />
    </TouchableOpacity>
  );

  const accountRows: Parameters<typeof renderRow>[0][] = [
    {
      icon: 'account-outline',
      label: 'User Information',
      onPress: onPressUserInfoButton,
    },
    {
      icon: 'cog-outline',
      label: 'User Settings',
      onPress: onPressUserSettingsButton,
    },
  ];
  if (userInfo?.isAnonymous) {
    accountRows.push({
      icon: 'account-arrow-up-outline',
      label: 'Promote User',
      onPress: onPressPromoteUserButton,
    });
  } else {
    accountRows.push(
      {
        icon: 'key-outline',
        label: 'Change Password',
        onPress: onPressChangePasswordButton,
      },
      {
        icon: 'face-recognition',
        label: 'Biometric Login',
        trailing: user.isBiometricEnabled ? 'On' : 'Off',
        onPress: user.isBiometricEnabled
          ? () => setDisableBiometricDialogVisible(true)
          : onPressEnableBiometricButton,
      },
      {
        icon: 'refresh',
        label: 'Reauthenticate',
        onPress: () => setReauthDialogVisible(true),
      }
    );
  }
  accountRows.push({
    icon: 'clock-outline',
    label: 'Show Auth Time',
    onPress: () => setAuthTimeDialogVisible(true),
  });

  const configRows: { key: string; value: string; mono?: boolean }[] = [
    {
      key: 'Endpoint',
      value: displayHost(activeAuthgearProvider?.endpoint ?? ''),
      mono: true,
    },
    {
      key: 'Client ID',
      value: activeAuthgearProvider?.clientID ?? '',
      mono: true,
    },
    {
      key: 'AuthUI color scheme',
      value: activeAuthgearProvider?.explicitColorScheme ?? 'System',
    },
    {
      key: 'Logout on app quit',
      value: activeAuthgearProvider?.useTransientTokenStorage ? 'On' : 'Off',
    },
    {
      key: 'Share session with browser',
      value: activeAuthgearProvider?.shareSessionWithSystemBrowser
        ? 'On'
        : 'Off',
    },
    {
      key: 'UI implementation',
      value:
        activeAuthgearProvider?.uiImplementation ??
        'asWebAuthenticationSession',
    },
    {
      key: 'Passcode fallback',
      value: activeAuthgearProvider?.allowFallbackToPasscodeInBiometric
        ? 'On'
        : 'Off',
    },
    {
      key: 'Pre-authenticated URL',
      value: activeAuthgearProvider?.preAuthenticatedURLEnabled
        ? ['On', ...activeAuthgearProvider.webApps.map((w) => w.name)].join(
            activeAuthgearProvider.webApps.length > 0 ? ' · ' : ''
          )
        : 'Off',
    },
  ];

  return (
    <>
      <LoadingSpinner loading={loading} />
      <StatusBar barStyle="light-content" />

      <ScrollView
        style={{ backgroundColor: theme.colors.background }}
        contentContainerStyle={{ paddingBottom: insets.bottom }}
      >
        <ScreenHero
          title={activeAuthgearProvider?.name ?? 'Authgear'}
          subtitle={displayHost(activeAuthgearProvider?.endpoint ?? '')}
          overlapped={showWebApps}
          right={
            <IconButton
              icon="information-outline"
              iconColor="#FFFFFF"
              accessibilityLabel="Configuration"
              onPress={() => setInfoDialogVisible(true)}
            />
          }
        >
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Icon source="account-outline" size={30} color={HERO_COLOR} />
            </View>
            <View style={styles.profileText}>
              <Text style={styles.welcome}>Welcome back</Text>
              <Text style={styles.displayName} numberOfLines={1}>
                {userDisplayName ?? ' '}
              </Text>
              <Text style={styles.userID} numberOfLines={1}>
                {userInfo?.sub ?? ' '}
              </Text>
            </View>
          </View>
        </ScreenHero>

        <View
          style={[
            styles.body,
            showWebApps ? styles.bodyOverlap : styles.bodyBelow,
          ]}
        >
          {showWebApps ? (
            <View style={[...cardStyle, styles.webAppsCard]}>
              <Text style={[styles.sectionLabel, { color: secondaryText }]}>
                WEB APPS
              </Text>
              <View style={styles.tileGrid}>
                {activeAuthgearProvider?.webApps.map((webApp, index) => {
                  const tint = TILE_TINTS[index % TILE_TINTS.length];
                  return (
                    <Pressable
                      key={webApp.id}
                      accessibilityRole="button"
                      accessibilityLabel={
                        webApp.openInSafari
                          ? `Open ${webApp.name} in Safari`
                          : `Open ${webApp.name}`
                      }
                      style={({ pressed }) => [
                        styles.tile,
                        pressed || openingWebAppID === webApp.id
                          ? [
                              styles.tilePressed,
                              {
                                borderColor: theme.colors.primary,
                                backgroundColor: pressedTileColor,
                              },
                            ]
                          : { borderColor: separatorColor },
                      ]}
                      disabled={openingWebAppID != null}
                      onPress={() => onOpenWebApp(webApp)}
                    >
                      <View style={styles.tileTop}>
                        <View
                          style={[
                            styles.tileIcon,
                            {
                              backgroundColor: isDark ? tint.dark : tint.light,
                            },
                          ]}
                        >
                          <Icon source="web" size={22} color={tint.ink} />
                        </View>
                        <Icon
                          source={
                            webApp.openInSafari
                              ? 'open-in-new'
                              : 'arrow-top-right'
                          }
                          size={18}
                          color={secondaryText}
                        />
                      </View>
                      <View>
                        <Text style={styles.tileName} numberOfLines={1}>
                          {webApp.name}
                        </Text>
                        <Text
                          style={[styles.tileHost, { color: secondaryText }]}
                          numberOfLines={1}
                        >
                          {webAppHost(webApp)}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <View>
            <Text style={[styles.sectionLabel, { color: secondaryText }]}>
              ACCOUNT
            </Text>
            <View style={[...cardStyle, styles.list]}>
              {accountRows.map((row, index) =>
                renderRow({ ...row, last: index === accountRows.length - 1 })
              )}
            </View>
          </View>

          {activeAuthgearProvider?.deleteAccountEnabled !== true ||
          userInfo?.isAnonymous ? null : (
            <TouchableOpacity
              accessibilityRole="button"
              style={[...cardStyle, styles.dangerButton]}
              onPress={onPressDeleteAccountButton}
            >
              <Icon
                source="account-remove-outline"
                size={20}
                color={ERROR_COLOR}
              />
              <Text style={styles.dangerText}>Delete account</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            accessibilityRole="button"
            style={[...cardStyle, styles.dangerButton]}
            onPress={() => setLogoutDialogVisible(true)}
          >
            <Icon source="logout" size={20} color={ERROR_COLOR} />
            <Text style={styles.dangerText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <BottomSheet
        visible={infoDialogVisible}
        onDismiss={() => setInfoDialogVisible(false)}
      >
        <View style={styles.sheetHeader}>
          <View style={[styles.sheetHeaderIcon, { backgroundColor: iconTint }]}>
            <Icon source="cog-outline" size={22} color={iconInk} />
          </View>
          <View>
            <Text style={styles.sheetTitle}>
              {activeAuthgearProvider?.name ?? 'Authgear'}
            </Text>
            <Text style={[styles.sheetSubtitle, { color: secondaryText }]}>
              Provider configuration
            </Text>
          </View>
        </View>
        <View>
          {configRows.map((row, index) => (
            <View
              key={row.key}
              style={[
                styles.configRow,
                index === configRows.length - 1
                  ? null
                  : {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: separatorColor,
                    },
              ]}
            >
              <Text style={[styles.configKey, { color: secondaryText }]}>
                {row.key}
              </Text>
              <Text
                style={[
                  styles.configValue,
                  row.mono ? styles.configValueMono : null,
                ]}
              >
                {row.value}
              </Text>
            </View>
          ))}
        </View>
        <View style={styles.sheetButtons}>
          <Button
            mode="contained-tonal"
            style={styles.sheetButton}
            contentStyle={styles.sheetButtonContent}
            onPress={() => {
              setInfoDialogVisible(false);
              if (activeAuthgearProvider != null) {
                navigation.navigate('AddEditProvider', {
                  providerId: activeAuthgearProvider.id,
                });
              }
            }}
          >
            Edit provider
          </Button>
          <Button
            mode="contained"
            style={styles.sheetButton}
            contentStyle={styles.sheetButtonContent}
            onPress={() => setInfoDialogVisible(false)}
          >
            Done
          </Button>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={authTimeDialogVisible}
        onDismiss={() => setAuthTimeDialogVisible(false)}
      >
        <View style={[styles.sheetIconCircle, { backgroundColor: iconTint }]}>
          <Icon source="clock-outline" size={28} color={iconInk} />
        </View>
        <View style={styles.sheetCenter}>
          <Text style={styles.sheetTitle}>Last authenticated</Text>
          <Text style={styles.authTime}>
            {authTime?.toLocaleTimeString() ?? 'Unknown'}
          </Text>
          <Text style={[styles.sheetBody, { color: secondaryText }]}>
            {authTime?.toDateString() ?? ''}
          </Text>
          <Text style={[styles.sheetMono, { color: secondaryText }]}>
            {authTime?.toISOString() ?? ''}
          </Text>
        </View>
        {userInfo?.isAnonymous ? null : (
          <Button
            mode="contained"
            style={styles.sheetSoloButton}
            contentStyle={styles.sheetButtonContent}
            onPress={onReauthenticateFromAuthTime}
          >
            Reauthenticate
          </Button>
        )}
        <Button
          mode="text"
          contentStyle={styles.sheetButtonContent}
          onPress={() => setAuthTimeDialogVisible(false)}
        >
          Close
        </Button>
      </BottomSheet>

      <BottomSheet
        visible={logoutDialogVisible}
        onDismiss={() => setLogoutDialogVisible(false)}
      >
        <View style={[styles.sheetIconCircle, { backgroundColor: logoutTint }]}>
          <Icon source="logout" size={26} color={ERROR_COLOR} />
        </View>
        <View style={styles.sheetCenter}>
          <Text style={styles.sheetTitle}>
            Log out of {activeAuthgearProvider?.name ?? 'Authgear'}?
          </Text>
          <Text style={[styles.sheetBody, { color: secondaryText }]}>
            This ends your session on this device. You can sign in again any
            time.
          </Text>
        </View>
        <Button
          mode="contained"
          buttonColor={ERROR_COLOR}
          style={styles.sheetSoloButton}
          contentStyle={styles.sheetButtonContent}
          onPress={onLogout}
        >
          Logout
        </Button>
        <Button
          mode="text"
          contentStyle={styles.sheetButtonContent}
          onPress={() => setLogoutDialogVisible(false)}
        >
          Cancel
        </Button>
      </BottomSheet>

      <AppDialog
        visible={reauthDialogVisible}
        onDismiss={() => setReauthDialogVisible(false)}
      >
        <Dialog.Title>Reauthenticate user?</Dialog.Title>
        <Dialog.Content>
          <Text style={[styles.dialogText, { color: secondaryText }]}>
            The auth time will be updated after reauthentication. This is useful
            to identify the users before sensitive operations.
          </Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setReauthDialogVisible(false)}>Cancel</Button>
          <Button onPress={onReauthenticate}>Re-auth</Button>
        </Dialog.Actions>
      </AppDialog>

      <AppDialog
        visible={reauthSuccessDialogVisible}
        onDismiss={() => setReauthSuccessDialogVisible(false)}
      >
        <Dialog.Title>Reauth success</Dialog.Title>
        <Dialog.Content>
          <Text style={[styles.dialogText, { color: secondaryText }]}>
            The auth time is now {authgear.getAuthTime()?.toISOString()}
          </Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setReauthSuccessDialogVisible(false)}>
            Dismiss
          </Button>
        </Dialog.Actions>
      </AppDialog>

      <AppDialog
        visible={disableBiometricDialogVisible}
        onDismiss={() => setDisableBiometricDialogVisible(false)}
      >
        <Dialog.Title>Disable Biometric Login?</Dialog.Title>
        <Dialog.Content>
          <Text style={[styles.dialogText, { color: secondaryText }]}>
            This will remove the biometric key from this device.
          </Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setDisableBiometricDialogVisible(false)}>
            Cancel
          </Button>
          <Button onPress={onDisableBiometric}>Disable</Button>
        </Dialog.Actions>
      </AppDialog>
    </>
  );
};

export default UserPanelScreen;
