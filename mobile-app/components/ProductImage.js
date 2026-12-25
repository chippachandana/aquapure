import React, { useState } from 'react';
import { Animated, Image, Modal, PanResponder, Text, TouchableOpacity, View } from 'react-native';
import { makeStyles } from '../theme';

export default function ProductImage({ uri, style }) {
  const styles = useStyles();
  const [failed, setFailed] = useState(false);
  if (uri && !failed) {
    return <Image source={{ uri }} style={[styles.image, style]} resizeMode="contain" onError={() => setFailed(true)} />;
  }
  return <View style={[styles.placeholder, style]}><Text style={styles.drop}>💧</Text></View>;
}

const distance = ([a, b]) => Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);

// Gesture state lives outside React: it changes on every finger movement.
function createZoom() {
  const scaleValue = new Animated.Value(1);
  const move = new Animated.ValueXY();
  const state = { scale: 1, x: 0, y: 0, pinch: null, live: null, lastTap: 0 };
  const settle = (scale, x, y) => {
    Object.assign(state, { scale, x, y });
    Animated.parallel([
      Animated.spring(scaleValue, { toValue: scale, useNativeDriver: false }),
      Animated.spring(move, { toValue: { x, y }, useNativeDriver: false }),
    ]).start();
  };
  const { panHandlers } = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { state.pinch = null; state.live = null; },
    onPanResponderMove: (event, gesture) => {
      const { touches } = event.nativeEvent;
      if (touches.length === 2) {
        state.pinch ??= { distance: distance(touches), scale: state.scale };
        state.scale = Math.min(5, Math.max(1, state.pinch.scale * (distance(touches) / state.pinch.distance)));
        scaleValue.setValue(state.scale);
      } else if (!state.pinch && state.scale > 1) {
        state.live = { x: state.x + gesture.dx, y: state.y + gesture.dy };
        move.setValue(state.live);
      }
    },
    onPanResponderRelease: (_event, gesture) => {
      if (state.live) Object.assign(state, state.live);
      const isTap = !state.pinch && Math.abs(gesture.dx) < 8 && Math.abs(gesture.dy) < 8;
      const now = Date.now();
      if (isTap && now - state.lastTap < 300) {
        state.lastTap = 0;
        settle(state.scale > 1 ? 1 : 2.5, 0, 0);
        return;
      }
      if (isTap) state.lastTap = now;
      if (state.scale <= 1) settle(1, 0, 0);
    },
  });
  return { panHandlers, transform: [...move.getTranslateTransform(), { scale: scaleValue }] };
}

// Full-screen viewer: pinch to zoom, drag to move, double-tap to zoom in or out.
export function ImageZoom({ uri, visible, onClose }) {
  const styles = useStyles();
  const [zoom] = useState(createZoom);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.stage} {...zoom.panHandlers}>
          <Animated.Image source={{ uri }} resizeMode="contain"
            style={[styles.full, { transform: zoom.transform }]} />
        </View>
        <Text style={styles.hint}>Pinch or double-tap to zoom</Text>
        <TouchableOpacity style={styles.close} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close image">
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((c) => ({
  image: { backgroundColor: '#FFFFFF', borderRadius: 8 },
  placeholder: { backgroundColor: c.soft, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  drop: { fontSize: 40 },
  backdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.95)' },
  stage: { flex: 1, overflow: 'hidden' },
  full: { width: '100%', height: '100%' },
  hint: { color: '#CBD5E1', textAlign: 'center', paddingBottom: 40 },
  close: { position: 'absolute', top: 45, right: 20, width: 44, height: 44, borderRadius: 22, backgroundColor: '#334155', alignItems: 'center', justifyContent: 'center' },
  closeText: { color: '#FFFFFF', fontSize: 20 },
}));
