import { BottomSheet, Group, Host, RNHostView } from '@expo/ui/swift-ui';
import { background, presentationDetents } from '@expo/ui/swift-ui/modifiers';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

/**
 * Control case: when true, the sheet is dismissed and we wait 700ms before
 * `router.replace('/form')`. Everything is clean in that case.
 * When false (the bug): `replace` fires while the sheet is still presented.
 */
const CLOSE_SHEET_FIRST = false;

export default function ScreenA() {
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [status, setStatus] = useState('mounted');

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    // 1. Present the sheet 1500ms after mount.
    timers.push(
      setTimeout(() => {
        setStatus('presenting sheet');
        setSheetOpen(true);
      }, 1500),
    );

    // 2. 1500ms later (sheet fully presented) navigate away with `replace`.
    timers.push(
      setTimeout(() => {
        if (CLOSE_SHEET_FIRST) {
          setStatus('closing sheet first (control case)');
          setSheetOpen(false);
          timers.push(
            setTimeout(() => {
              setStatus('replacing');
              router.replace('/form');
            }, 700),
          );
        } else {
          setStatus('replacing WITH SHEET STILL OPEN');
          router.replace('/form');
        }
      }, 3000),
    );

    return () => timers.forEach(clearTimeout);
  }, [router]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold' }}>Screen A</Text>
      <Text>status: {status}</Text>
      <Text>CLOSE_SHEET_FIRST: {String(CLOSE_SHEET_FIRST)}</Text>

      <Host style={{ position: 'absolute', width: 0, height: 0 }}>
        <BottomSheet isPresented={sheetOpen} onIsPresentedChange={setSheetOpen}>
          <Group
            modifiers={[presentationDetents([{ height: 280 }]), background('#00000080')]}
          >
            <RNHostView matchContents>
              <View style={{ padding: 24, gap: 12, alignItems: 'center' }}>
                <Text style={{ color: 'white', fontSize: 18 }}>
                  RN content inside the sheet
                </Text>
                <Pressable
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? '#888' : '#444',
                    paddingHorizontal: 20,
                    paddingVertical: 10,
                    borderRadius: 8,
                  })}
                  onPress={() => {}}
                >
                  <Text style={{ color: 'white' }}>A pressable (attaches touch handler)</Text>
                </Pressable>
              </View>
            </RNHostView>
          </Group>
        </BottomSheet>
      </Host>
    </View>
  );
}
