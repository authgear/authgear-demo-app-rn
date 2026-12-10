import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const HERO_COLOR = '#0A6CC2';
export const HERO_TEXT_SECONDARY = '#E3F0FF';

// Height of the hero's bottom padding that content below may overlap.
export const HERO_OVERLAP = 44;

interface ScreenHeroProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  // Leaves room at the bottom for a card that overlaps the hero.
  overlapped?: boolean;
  children?: React.ReactNode;
}

const ScreenHero: React.FC<ScreenHeroProps> = ({
  title,
  subtitle,
  onBack,
  right,
  overlapped = false,
  children,
}) => {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.hero,
        onBack != null ? styles.heroWithBack : null,
        overlapped ? styles.overlapped : styles.notOverlapped,
        { paddingTop: insets.top + 4 },
      ]}
    >
      <View style={styles.top}>
        {onBack != null ? (
          <IconButton
            icon="chevron-left"
            iconColor="#FFFFFF"
            accessibilityLabel="Back"
            style={styles.back}
            onPress={onBack}
          />
        ) : null}
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle != null && subtitle !== '' ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  hero: {
    backgroundColor: HERO_COLOR,
    paddingLeft: 20,
    paddingRight: 6,
  },
  heroWithBack: { paddingLeft: 6 },
  overlapped: { paddingBottom: HERO_OVERLAP + 20 },
  notOverlapped: { paddingBottom: 24 },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  back: { margin: 0 },
  titleBlock: { flex: 1, minWidth: 0 },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '600' },
  subtitle: { color: HERO_TEXT_SECONDARY, fontSize: 13 },
});

export default ScreenHero;
