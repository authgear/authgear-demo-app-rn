import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { MD2Theme, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface BottomSheetProps {
  visible: boolean;
  onDismiss: () => void;
  children: React.ReactNode;
}

// A native Modal for the same reason as AppDialog: paper's Portal'd overlays
// break on React Native 0.86 new architecture.
const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  onDismiss,
  children,
}) => {
  const theme = useTheme<MD2Theme>();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onDismiss}
    >
      <Pressable style={styles.backdrop} onPress={onDismiss}>
        {/* Swallow presses on the sheet so they do not dismiss it. */}
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surface,
              paddingBottom: Math.max(insets.bottom, 16) + 12,
            },
          ]}
          onPress={() => {}}
        >
          <View
            style={[styles.handle, { backgroundColor: theme.colors.disabled }]}
          />
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(10, 20, 35, 0.5)',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    paddingHorizontal: 20,
    gap: 16,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    opacity: 0.35,
  },
});

export default BottomSheet;
