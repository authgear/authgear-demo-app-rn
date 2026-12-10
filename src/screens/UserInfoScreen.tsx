import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Appbar, Icon, MD2Theme, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList } from '../App';
import Clipboard from '@react-native-clipboard/clipboard';
import authgear from '@authgear/react-native';

const SUCCESS_INK = '#1E7B3C';

const styles = StyleSheet.create({
  content: { padding: 16, gap: 18 },
  card: {
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#102440',
    shadowOpacity: 0.06,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  summary: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryText: { flex: 1, minWidth: 0, gap: 6 },
  summaryName: { fontSize: 20, fontWeight: '600' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
  hint: { marginTop: -6, marginHorizontal: 4, fontSize: 13 },
  sectionLabel: {
    marginLeft: 4,
    marginBottom: 8,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  field: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  fieldText: { flex: 1, minWidth: 0, gap: 3 },
  fieldLabel: { fontSize: 13 },
  fieldKey: { fontSize: 11, fontFamily: 'Menlo' },
  fieldValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  fieldValue: { fontSize: 16 },
  fieldValueMono: { fontSize: 13, fontFamily: 'Menlo' },
  toggle: {
    minHeight: 52,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleLabel: { flex: 1, fontSize: 16 },
  toggleAction: { fontSize: 14 },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#14171C',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  toastText: { color: '#FFFFFF', fontSize: 14 },
});

interface Field {
  label: string;
  key: string;
  value?: string;
  mono?: boolean;
  verified?: boolean;
}

interface Section {
  title: string;
  fields: Field[];
}

function yesNo(value: boolean | undefined): string | undefined {
  return value == null ? undefined : value ? 'Yes' : 'No';
}

type UserInfoScreenProps = NativeStackScreenProps<
  RootStackParamList,
  'UserInfo'
>;

const UserInfoScreen: React.FC<UserInfoScreenProps> = (props) => {
  const navigation = props.navigation;
  const userInfo = props.route.params?.userInfo;
  const theme = useTheme<MD2Theme>();
  const insets = useSafeAreaInsets();

  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(
    () => () => {
      if (toastTimer.current != null) {
        clearTimeout(toastTimer.current);
      }
    },
    []
  );

  const showToast = useCallback((message: string) => {
    if (toastTimer.current != null) {
      clearTimeout(toastTimer.current);
    }
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 1200);
  }, []);

  const sections: Section[] = useMemo(
    () => [
      {
        title: 'ACCOUNT',
        fields: [
          { label: 'User ID', key: 'id', value: userInfo?.sub, mono: true },
          {
            label: 'Last login',
            key: 'last_login_at',
            value: authgear.getAuthTime()?.toISOString(),
            mono: true,
          },
          {
            label: 'Verified',
            key: 'is_verified',
            value: yesNo(userInfo?.isVerified),
          },
          {
            label: 'Anonymous',
            key: 'is_anonymous',
            value: yesNo(userInfo?.isAnonymous),
          },
          {
            label: 'Can reauthenticate',
            key: 'can_reauthenticate',
            value: yesNo(userInfo?.canReauthenticate),
          },
        ],
      },
      {
        title: 'CONTACT',
        fields: [
          {
            label: 'Email',
            key: 'email',
            value: userInfo?.email,
            verified: userInfo?.emailVerified,
          },
          {
            label: 'Phone',
            key: 'phone_number',
            value: userInfo?.phoneNumber,
            verified: userInfo?.phoneNumberVerified,
          },
        ],
      },
      {
        title: 'PROFILE',
        fields: [
          {
            label: 'Preferred username',
            key: 'preferred_username',
            value: userInfo?.preferredUsername,
          },
          { label: 'Name', key: 'name', value: userInfo?.name },
          {
            label: 'Given name',
            key: 'given_name',
            value: userInfo?.givenName,
          },
          {
            label: 'Middle name',
            key: 'middle_name',
            value: userInfo?.middleName,
          },
          {
            label: 'Family name',
            key: 'family_name',
            value: userInfo?.familyName,
          },
          { label: 'Nickname', key: 'nickname', value: userInfo?.nickname },
          { label: 'Picture', key: 'picture', value: userInfo?.picture },
          { label: 'Profile', key: 'profile', value: userInfo?.profile },
          { label: 'Website', key: 'website', value: userInfo?.website },
          { label: 'Gender', key: 'gender', value: userInfo?.gender },
          { label: 'Birthdate', key: 'birthdate', value: userInfo?.birthdate },
          { label: 'Time zone', key: 'zoneinfo', value: userInfo?.zoneinfo },
          { label: 'Locale', key: 'locale', value: userInfo?.locale },
        ],
      },
      {
        title: 'ADDRESS',
        fields: [
          {
            label: 'Formatted',
            key: 'address.formatted',
            value: userInfo?.address?.formatted,
          },
          {
            label: 'Street address',
            key: 'address.street_address',
            value: userInfo?.address?.streetAddress,
          },
          {
            label: 'Locality',
            key: 'address.locality',
            value: userInfo?.address?.locality,
          },
          {
            label: 'Region',
            key: 'address.region',
            value: userInfo?.address?.region,
          },
          {
            label: 'Postal code',
            key: 'address.postal_code',
            value: userInfo?.address?.postalCode,
          },
          {
            label: 'Country',
            key: 'address.country',
            value: userInfo?.address?.country,
          },
        ],
      },
    ],
    [userInfo]
  );

  const displayName =
    userInfo?.name ??
    userInfo?.preferredUsername ??
    userInfo?.email ??
    userInfo?.phoneNumber ??
    (userInfo?.isAnonymous ? 'Guest' : 'User');

  const copyField = (field: Field) => {
    Clipboard.setString(field.key + ': ' + (field.value ?? ''));
    showToast(`Copied ${field.label}`);
  };

  const copyAll = () => {
    const all: Record<string, string | boolean | null> = {};
    for (const section of sections) {
      for (const field of section.fields) {
        all[field.key] = field.value ?? null;
        if (field.verified != null) {
          all[field.key + '_verified'] = field.verified;
        }
      }
    }
    Clipboard.setString(JSON.stringify(all, null, 2));
    showToast('Copied all as JSON');
  };

  const isDark = theme.dark;
  const separatorColor = isDark ? 'rgba(255, 255, 255, 0.08)' : '#EEF0F3';
  const secondaryText = theme.colors.disabled;
  const cardStyle = [styles.card, { backgroundColor: theme.colors.surface }];
  const neutralBadge = isDark ? 'rgba(255, 255, 255, 0.1)' : '#EEF0F3';
  const successBadge = isDark ? 'rgba(30, 123, 60, 0.3)' : '#E7F6EC';
  const successInk = isDark ? '#7EE2A1' : SUCCESS_INK;
  const infoBadge = isDark ? 'rgba(10, 108, 194, 0.3)' : '#EAF5FF';
  const infoInk = isDark ? '#7CC0FF' : '#0A5AA3';

  const renderBadge = (
    label: string,
    bg: string,
    ink: string,
    check = false
  ) => (
    <View key={label} style={[styles.badge, { backgroundColor: bg }]}>
      {check ? <Icon source="check" size={12} color={ink} /> : null}
      <Text style={[styles.badgeText, { color: ink }]}>{label}</Text>
    </View>
  );

  const renderField = (field: Field, last: boolean) => (
    <TouchableOpacity
      key={field.key}
      accessibilityRole="button"
      accessibilityLabel={`Copy ${field.label}`}
      style={[
        styles.field,
        last
          ? null
          : {
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: separatorColor,
            },
      ]}
      onPress={() => copyField(field)}
    >
      <View style={styles.fieldText}>
        <Text style={[styles.fieldLabel, { color: secondaryText }]}>
          {field.label}{' '}
          <Text style={[styles.fieldKey, { color: secondaryText }]}>
            {field.key}
          </Text>
        </Text>
        <View style={styles.fieldValueRow}>
          {field.value != null && field.value !== '' ? (
            <Text
              style={field.mono ? styles.fieldValueMono : styles.fieldValue}
            >
              {field.value}
            </Text>
          ) : (
            <Text style={[styles.fieldValue, { color: secondaryText }]}>
              Not set
            </Text>
          )}
          {field.verified === true
            ? renderBadge('Verified', successBadge, successInk, true)
            : null}
        </View>
      </View>
      <Icon source="content-copy" size={18} color={secondaryText} />
    </TouchableOpacity>
  );

  const renderSection = (section: Section) => {
    // Contact fields stay visible even when empty; elsewhere, empty fields
    // fold away so the screen is not a long list of blanks.
    const alwaysShow =
      section.title === 'ACCOUNT' || section.title === 'CONTACT';
    const filled = alwaysShow
      ? section.fields
      : section.fields.filter((f) => f.value != null && f.value !== '');
    const empty = alwaysShow
      ? []
      : section.fields.filter((f) => f.value == null || f.value === '');
    const isExpanded = expanded[section.title] === true;
    const visible = isExpanded ? [...filled, ...empty] : filled;
    return (
      <View key={section.title}>
        <Text style={[styles.sectionLabel, { color: secondaryText }]}>
          {section.title}
        </Text>
        <View style={cardStyle}>
          {visible.map((field, index) =>
            renderField(
              field,
              index === visible.length - 1 && empty.length === 0
            )
          )}
          {empty.length > 0 ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ expanded: isExpanded }}
              style={styles.toggle}
              onPress={() =>
                setExpanded((e) => ({ ...e, [section.title]: !isExpanded }))
              }
            >
              <Text style={styles.toggleLabel}>
                {empty.length} empty {empty.length === 1 ? 'field' : 'fields'}
              </Text>
              <Text style={[styles.toggleAction, { color: secondaryText }]}>
                {isExpanded ? 'Hide' : 'Show'}
              </Text>
              <Icon
                source={isExpanded ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={secondaryText}
              />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title="User Information" />
        <Appbar.Action
          icon="content-copy"
          accessibilityLabel="Copy all as JSON"
          onPress={copyAll}
        />
      </Appbar.Header>

      <ScrollView
        style={{ backgroundColor: theme.colors.background }}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 28 },
        ]}
      >
        <View style={[...cardStyle, styles.summary]}>
          <View style={[styles.avatar, { backgroundColor: infoBadge }]}>
            <Icon source="account-outline" size={26} color={infoInk} />
          </View>
          <View style={styles.summaryText}>
            <Text style={styles.summaryName} numberOfLines={1}>
              {displayName}
            </Text>
            <View style={styles.badges}>
              {userInfo?.isVerified
                ? renderBadge('Verified', successBadge, successInk)
                : renderBadge('Not verified', neutralBadge, secondaryText)}
              {userInfo?.isAnonymous
                ? renderBadge('Anonymous', neutralBadge, secondaryText)
                : renderBadge('Not anonymous', neutralBadge, secondaryText)}
              {userInfo?.canReauthenticate
                ? renderBadge('Can reauthenticate', infoBadge, infoInk)
                : null}
            </View>
          </View>
        </View>
        <Text style={[styles.hint, { color: secondaryText }]}>
          Tap a field to copy it.
        </Text>
        {sections.map(renderSection)}
      </ScrollView>

      {toast != null ? (
        <View
          pointerEvents="none"
          style={[styles.toast, { bottom: insets.bottom + 24 }]}
        >
          <Icon source="check" size={16} color="#7EE2A1" />
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </>
  );
};

export default UserInfoScreen;
