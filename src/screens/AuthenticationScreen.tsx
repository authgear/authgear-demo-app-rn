import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, Button, Icon, Text, MD2Theme } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  getBiometricOptions,
  redirectURI,
  RootStackParamList,
  wechatRedirectURI,
} from '../App';
import { useProviders } from '../context/ProvidersProvider';
import { isAuthgearProvider } from '../providers/types';
import ShowError from '../ShowError';
import { useUser } from '../context/UserProvider';
import authgear from '@authgear/react-native';
import ScreenHero, { HERO_COLOR, HERO_OVERLAP } from '../ScreenHero';
import { displayHost } from '../util/url';

const styles = StyleSheet.create({
  intro: { alignItems: 'center', gap: 12, marginTop: 24, paddingRight: 14 },
  introIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  introTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
  },
  body: { marginTop: -HERO_OVERLAP, paddingHorizontal: 16, gap: 12 },
  card: {
    borderRadius: 18,
    padding: 16,
    gap: 12,
    shadowColor: '#102440',
    shadowOpacity: 0.1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  button: { borderRadius: 14 },
  buttonContent: { height: 50 },
  buttonText: { fontSize: 16, fontWeight: '600' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth },
  dividerText: { fontSize: 13 },
});

type Props = NativeStackScreenProps<RootStackParamList, 'AuthgearLogin'>;

type PendingAction = 'signup' | 'login' | 'biometric' | 'guest';

const AuthenticationScreen: React.FC<Props> = ({ navigation, route }) => {
  const theme = useTheme<MD2Theme>();
  const { providers, activateAuthgear, activeAuthgearProvider } =
    useProviders();
  const user = useUser();
  const insets = useSafeAreaInsets();

  const providerId = route.params.providerId;
  const provider = providers.find((p) => p.id === providerId);

  // The action in progress; its button shows the spinner.
  const [pending, setPending] = useState<PendingAction | null>(null);
  const loading = pending != null;
  const [dispatchAction, setDispatchAction] = useState<(() => void) | null>(
    null
  );

  // Configure the Authgear SDK for the selected provider on mount.
  useEffect(() => {
    if (provider != null && isAuthgearProvider(provider)) {
      activateAuthgear(provider).catch((e) => ShowError(e));
    }
  }, [provider, activateAuthgear]);

  useEffect(() => {
    if (loading || dispatchAction == null) {
      return;
    }
    setTimeout(dispatchAction, 100);
    setDispatchAction(null);
  }, [dispatchAction, loading]);

  const colorScheme = activeAuthgearProvider?.explicitColorScheme ?? undefined;

  const authenticate = useCallback(
    (page: 'signup' | 'login') => {
      async function auth() {
        setPending(page);
        try {
          const { userInfo } = await authgear.authenticate({
            redirectURI,
            wechatRedirectURI,
            page,
            colorScheme,
          });
          setDispatchAction(
            () => () => navigation.replace('UserPanel', { userInfo })
          );
        } finally {
          setPending(null);
        }
      }
      auth().catch((e) => ShowError(e));
    },
    [colorScheme, navigation]
  );

  const onPressSignup = useCallback(
    () => authenticate('signup'),
    [authenticate]
  );
  const onPressLogin = useCallback(() => authenticate('login'), [authenticate]);

  const onPressBiometricLogin = useCallback(() => {
    async function biometricLogin() {
      setPending('biometric');
      try {
        const options = getBiometricOptions({
          forEnableBiometric: false,
          allowFallbackToPasscode:
            activeAuthgearProvider?.allowFallbackToPasscodeInBiometric ?? false,
        });
        const { userInfo } = await authgear.authenticateBiometric(options);
        setDispatchAction(
          () => () => navigation.replace('UserPanel', { userInfo })
        );
      } finally {
        setPending(null);
      }
    }
    biometricLogin().catch((e) => ShowError(e));
  }, [activeAuthgearProvider, navigation]);

  const onPressGuestLogin = useCallback(() => {
    async function guestLogin() {
      setPending('guest');
      try {
        const { userInfo } = await authgear.authenticateAnonymously();
        setDispatchAction(
          () => () => navigation.replace('UserPanel', { userInfo })
        );
      } finally {
        setPending(null);
      }
    }
    guestLogin().catch((e) => ShowError(e));
  }, [navigation]);

  // While an action runs, its button shows React Native's spinner. Paper's
  // `loading` spinner is drawn as two arcs that drift apart on this React
  // Native version, so it looks like two spinners.
  const buttonIcon = (action: PendingAction, icon?: string) =>
    pending === action
      ? ({ color }: { color: string }) => (
          <ActivityIndicator size="small" color={color} />
        )
      : icon;

  const isDark = theme.dark;
  const separatorColor = isDark ? 'rgba(255, 255, 255, 0.12)' : '#E3E7ED';

  return (
    <>
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={{ backgroundColor: theme.colors.background }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <ScreenHero
          title={provider?.name ?? 'Authgear'}
          subtitle={displayHost(activeAuthgearProvider?.endpoint ?? '')}
          onBack={() => navigation.goBack()}
          overlapped={true}
        >
          <View style={styles.intro}>
            <View style={styles.introIcon}>
              <Icon
                source="shield-account-outline"
                size={36}
                color={HERO_COLOR}
              />
            </View>
            <Text style={styles.introTitle}>Sign in or create an account</Text>
          </View>
        </ScreenHero>
        <View style={styles.body}>
          <View
            style={[styles.card, { backgroundColor: theme.colors.surface }]}
          >
            {user.isBiometricEnabled ? (
              <Button
                mode="contained"
                icon={buttonIcon('biometric', 'face-recognition')}
                uppercase={false}
                style={styles.button}
                contentStyle={styles.buttonContent}
                labelStyle={styles.buttonText}
                disabled={loading}
                onPress={onPressBiometricLogin}
              >
                Login with biometric
              </Button>
            ) : null}
            <Button
              mode={user.isBiometricEnabled ? 'outlined' : 'contained'}
              uppercase={false}
              style={styles.button}
              contentStyle={styles.buttonContent}
              labelStyle={styles.buttonText}
              icon={buttonIcon('signup')}
              disabled={loading}
              onPress={onPressSignup}
            >
              Signup
            </Button>
            <Button
              mode="outlined"
              uppercase={false}
              style={styles.button}
              contentStyle={styles.buttonContent}
              labelStyle={styles.buttonText}
              icon={buttonIcon('login')}
              disabled={loading}
              onPress={onPressLogin}
            >
              Login
            </Button>
            <View style={styles.dividerRow}>
              <View
                style={[
                  styles.dividerLine,
                  { backgroundColor: separatorColor },
                ]}
              />
              <Text
                style={[styles.dividerText, { color: theme.colors.disabled }]}
              >
                or
              </Text>
              <View
                style={[
                  styles.dividerLine,
                  { backgroundColor: separatorColor },
                ]}
              />
            </View>
            <Button
              mode="text"
              icon={buttonIcon('guest', 'incognito')}
              uppercase={false}
              style={styles.button}
              contentStyle={styles.buttonContent}
              labelStyle={styles.buttonText}
              disabled={loading}
              onPress={onPressGuestLogin}
            >
              Continue as guest
            </Button>
          </View>
        </View>
      </ScrollView>
    </>
  );
};

export default AuthenticationScreen;
