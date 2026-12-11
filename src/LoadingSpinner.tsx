import React from 'react';
// React Native's spinner: Paper's is drawn as two arcs that drift apart on
// this React Native version, so it looks like two spinners.
import { ActivityIndicator, StyleSheet } from 'react-native';
import { MD2Theme, useTheme } from 'react-native-paper';

const styles = StyleSheet.create({
  loading: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

interface LoadingSpinnerProps {
  loading: boolean;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = (props) => {
  const loading = props.loading;
  const theme = useTheme<MD2Theme>();

  return (
    <ActivityIndicator
      animating={loading}
      size="large"
      color={theme.colors.primary}
      // The spinner is an absolute, full-screen overlay. When idle it must let
      // touches pass through, otherwise it swallows taps on anything rendered
      // before it in the tree (e.g. the Appbar header's back/action buttons).
      pointerEvents={loading ? 'auto' : 'none'}
      style={loading ? [styles.loading, { zIndex: 1 }] : styles.loading}
    />
  );
};

export default LoadingSpinner;
