import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

/**
 * Screen B — the victim. After the replace-with-open-sheet, watch for:
 *  1. A gray rectangle flashing over this screen just below the status bar.
 *  2. The Pressable's UIView frame diverging from the Yoga layout
 *     (onLayout says 94x94, measureInWindow reports something huge).
 */
export default function ScreenB() {
  const pressableRef = useRef<View>(null);
  const [count, setCount] = useState(0);
  const [yogaSize, setYogaSize] = useState<{ w: number; h: number } | null>(null);
  const [nativeRect, setNativeRect] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  // Poll measureInWindow every 500ms for the first 5s.
  useEffect(() => {
    const interval = setInterval(() => {
      pressableRef.current?.measureInWindow((x, y, w, h) => {
        setNativeRect({ x, y, w, h });
      });
    }, 500);
    const stop = setTimeout(() => clearInterval(interval), 5000);
    return () => {
      clearInterval(interval);
      clearTimeout(stop);
    };
  }, []);

  const mismatch =
    yogaSize !== null &&
    nativeRect !== null &&
    (Math.abs(yogaSize.w - nativeRect.w) > 2 || Math.abs(yogaSize.h - nativeRect.h) > 2);

  const fmt = (n: number) => Math.round(n * 10) / 10;

  return (
    <View style={{ flex: 1, alignItems: 'center', paddingTop: 60, gap: 16 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold' }}>Screen B (after replace)</Text>

      <Pressable
        ref={pressableRef}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setYogaSize({ w: width, h: height });
        }}
        onPress={() => setCount((c) => c + 1)}
        style={({ pressed }) => ({
          width: 94,
          height: 94,
          borderRadius: 94,
          backgroundColor: pressed ? '#c2185b' : '#2196f3',
          alignItems: 'center',
          justifyContent: 'center',
        })}
      >
        <Text style={{ color: 'white', fontSize: 24, fontWeight: 'bold' }}>{count}</Text>
      </Pressable>

      <TextInput
        placeholder="Tap here to focus"
        style={{
          borderWidth: 1,
          borderColor: '#999',
          borderRadius: 8,
          width: 240,
          padding: 10,
        }}
      />

      <Text>presses: {count}</Text>
      <Text>yoga: {yogaSize ? `${fmt(yogaSize.w)}x${fmt(yogaSize.h)}` : '(waiting)'}</Text>
      <Text>
        native:{' '}
        {nativeRect
          ? `${fmt(nativeRect.w)}x${fmt(nativeRect.h)} @ (${fmt(nativeRect.x)},${fmt(nativeRect.y)})`
          : '(waiting)'}
      </Text>
      {mismatch ? (
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: 'red' }}>MISMATCH!</Text>
      ) : (
        <Text style={{ color: 'green' }}>yoga/native agree</Text>
      )}
    </View>
  );
}
