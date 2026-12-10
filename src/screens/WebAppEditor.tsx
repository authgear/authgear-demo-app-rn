import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Appbar,
  Button,
  MD2Theme,
  Switch,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { WebApp } from '../providers/types';
import { randomId } from '../util/id';
import ShowError from '../ShowError';

interface WebAppEditorProps {
  // undefined: closed. null: adding a new web app.
  webApp: WebApp | null | undefined;
  onSave: (webApp: WebApp) => void;
  onDelete: (id: string) => void;
  onDismiss: () => void;
}

// A full-screen native Modal, so the unsaved provider form underneath keeps
// its state while a web app is edited.
const WebAppEditor: React.FC<WebAppEditorProps> = ({
  webApp,
  onSave,
  onDelete,
  onDismiss,
}) => {
  const theme = useTheme<MD2Theme>();
  const [name, setName] = useState('');
  const [clientID, setClientID] = useState('');
  const [url, setURL] = useState('');
  const [openInSafari, setOpenInSafari] = useState(false);

  useEffect(() => {
    if (webApp !== undefined) {
      setName(webApp?.name ?? '');
      setClientID(webApp?.clientID ?? '');
      setURL(webApp?.url ?? '');
      setOpenInSafari(webApp?.openInSafari ?? false);
    }
  }, [webApp]);

  const save = () => {
    if (name.trim() === '' || clientID.trim() === '' || url.trim() === '') {
      ShowError(new Error('Name, client ID and URL are required.'));
      return;
    }
    if (!/^https?:\/\/[^/?#]+/i.test(url.trim())) {
      ShowError(new Error('URL must start with http:// or https://'));
      return;
    }
    onSave({
      id: webApp?.id ?? randomId(),
      name: name.trim(),
      clientID: clientID.trim(),
      url: url.trim(),
      openInSafari,
    });
  };

  return (
    <Modal
      visible={webApp !== undefined}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onDismiss}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
        edges={['bottom']}
      >
        <Appbar.Header>
          <Appbar.BackAction onPress={onDismiss} />
          <Appbar.Content title={webApp ? 'Edit web app' : 'Add web app'} />
        </Appbar.Header>
        <ScrollView contentContainerStyle={styles.content}>
          <TextInput
            style={styles.field}
            mode="outlined"
            label="Name"
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.field}
            mode="outlined"
            label="Web app client ID"
            value={clientID}
            onChangeText={setClientID}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TextInput
            style={styles.field}
            mode="outlined"
            label="Web app URL"
            value={url}
            onChangeText={setURL}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="https://example.com/"
          />
          <Text style={[styles.hint, { color: theme.colors.disabled }]}>
            Add the URL&apos;s origin to the pre-authenticated URL allowed
            origins of this app&apos;s client and the web app&apos;s client.
          </Text>
          <View style={styles.toggleRow}>
            <Text>Open in Safari</Text>
            <Switch value={openInSafari} onValueChange={setOpenInSafari} />
          </View>
          <Text style={[styles.hint, { color: theme.colors.disabled }]}>
            Off: opens in an in-app web view.
          </Text>
          <Button mode="contained" style={styles.saveButton} onPress={save}>
            Save
          </Button>
          {webApp ? (
            <Button
              mode="text"
              style={styles.deleteButton}
              textColor={theme.colors.error}
              onPress={() => onDelete(webApp.id)}
            >
              Delete
            </Button>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { padding: 16 },
  field: { marginVertical: 8 },
  hint: { fontSize: 12, marginTop: 4 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  saveButton: { marginTop: 24 },
  deleteButton: { marginTop: 12 },
});

export default WebAppEditor;
