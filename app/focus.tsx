import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { THEMES, formatTime, useAppStore } from '../store';

const STAGE_LABELS = ['알 단계', '유아기', '탐색기', '성장기', '도약기', '완성기'] as const;
const STAGE_EMOJI = ['🥚', '🐣', '🐤', '🐥', '🐓', '🐉'] as const;

type TransitionState = { from: number; to: number; active: boolean };

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export default function FocusScreen() {
  const { state, isRunning, secondsLeft, startTimer, pauseTimer, stopTimer } = useAppStore();
  const theme = THEMES[state.selectedTheme];

  const [transition, setTransition] = useState<TransitionState>({ from: 0, to: 0, active: false });

  const swayAnim = useRef(new Animated.Value(0)).current;
  const walkAnim = useRef(new Animated.Value(0)).current;
  const flyAnim = useRef(new Animated.Value(0)).current;
  const fireAnim = useRef(new Animated.Value(0)).current;
  const transitionAnim = useRef(new Animated.Value(0)).current;
  const prevStageRef = useRef(0);

  const sessionTotal = state.focusPresetMinutes * 60;

  const stageIndex = useMemo(() => {
    const elapsed = clamp(sessionTotal - secondsLeft, 0, sessionTotal);
    const unit = sessionTotal / 15;

    if (elapsed < unit * 5) return 0;
    if (elapsed < unit * 9) return 1;
    if (elapsed < unit * 12) return 2;
    if (elapsed < unit * 14) return 3;
    if (elapsed < unit * 15) return 4;
    return 5;
  }, [secondsLeft, sessionTotal]);

  const progress = clamp(1 - secondsLeft / Math.max(1, sessionTotal), 0, 1);

  useEffect(() => {
    const prev = prevStageRef.current;
    if (stageIndex !== prev) {
      setTransition({ from: prev, to: stageIndex, active: true });
      transitionAnim.setValue(0);
      Animated.timing(transitionAnim, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(() => setTransition((t) => ({ ...t, active: false })));
      prevStageRef.current = stageIndex;
    }
  }, [stageIndex, transitionAnim]);

  useEffect(() => {
    const swayLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(swayAnim, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(swayAnim, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    swayLoop.start();
    return () => swayLoop.stop();
  }, [swayAnim]);

  useEffect(() => {
    if (!(isRunning && stageIndex >= 2 && stageIndex <= 4)) {
      walkAnim.stopAnimation();
      walkAnim.setValue(0);
      return;
    }

    const duration = stageIndex === 2 ? 2800 : stageIndex === 3 ? 1700 : 1200;
    const walkLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(walkAnim, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }),
        Animated.timing(walkAnim, { toValue: 0, duration, easing: Easing.linear, useNativeDriver: true }),
      ]),
    );

    walkLoop.start();
    return () => walkLoop.stop();
  }, [stageIndex, isRunning, walkAnim]);

  useEffect(() => {
    if (!(isRunning && stageIndex === 5)) {
      flyAnim.stopAnimation();
      flyAnim.setValue(0);
      return;
    }

    const flyLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(flyAnim, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(flyAnim, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );

    flyLoop.start();
    return () => flyLoop.stop();
  }, [stageIndex, isRunning, flyAnim]);

  useEffect(() => {
    const shouldFire = isRunning && secondsLeft <= 15 && secondsLeft > 0;

    if (!shouldFire) {
      fireAnim.stopAnimation();
      fireAnim.setValue(0);
      return;
    }

    const fireLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(fireAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.timing(fireAnim, { toValue: 0.4, duration: 220, useNativeDriver: true }),
      ]),
    );

    fireLoop.start();
    return () => fireLoop.stop();
  }, [isRunning, secondsLeft, fireAnim]);

  const eggShake = 2 + progress * 14;
  const eggRotate = swayAnim.interpolate({ inputRange: [0, 1], outputRange: [`-${eggShake}deg`, `${eggShake}deg`] });
  const chickWobble = swayAnim.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '10deg'] });

  const walkX = walkAnim.interpolate({ inputRange: [0, 1], outputRange: [-34, 34] });
  const walkBounce = walkAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -8, 0] });

  const flyX = flyAnim.interpolate({ inputRange: [0, 1], outputRange: [-48, 48] });
  const flyY = flyAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [6, -18, 6] });

  const fireScale = fireAnim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.2] });
  const fireX = fireAnim.interpolate({ inputRange: [0, 1], outputRange: [10, 78] });

  function renderTransitionCharacter() {
    const fadeOut = transitionAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
    const fadeIn = transitionAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

    if (transition.from === 1 && transition.to === 2) {
      const shardX = transitionAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 28] });
      const entryX = transitionAnim.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] });
      const entryY = transitionAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
      return (
        <View style={styles.transitionWrap}>
          <Animated.Text style={[styles.shard, { left: 84, opacity: fadeOut, transform: [{ translateX: Animated.multiply(shardX, -1) }] }]}>◜</Animated.Text>
          <Animated.Text style={[styles.shard, { left: 136, opacity: fadeOut, transform: [{ translateX: shardX }] }]}>◝</Animated.Text>
          <Animated.Text style={[styles.stageEmoji, { opacity: fadeIn, transform: [{ translateX: entryX }, { translateY: entryY }] }]}>🐤</Animated.Text>
          <View style={styles.groundTransition} />
        </View>
      );
    }

    if (transition.from === 2 && transition.to === 3) {
      const grow = transitionAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.16] });
      return (
        <View style={styles.transitionWrap}>
          <Animated.Text style={[styles.stageEmoji, { opacity: fadeIn, transform: [{ scale: grow }] }]}>🐥</Animated.Text>
        </View>
      );
    }

    if (transition.from === 3 && transition.to === 4) {
      const morphScale = transitionAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.08] });
      return (
        <View style={styles.transitionWrap}>
          <Animated.Text style={[styles.stageEmoji, { opacity: fadeOut, transform: [{ scale: morphScale }] }]}>🐥</Animated.Text>
          <Animated.Text style={[styles.stageEmoji, styles.absoluteTransition, { opacity: fadeIn }]}>🐓</Animated.Text>
        </View>
      );
    }

    if (transition.from === 4 && transition.to === 5) {
      const leapY = transitionAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -22] });
      return (
        <View style={styles.transitionWrap}>
          <Animated.Text style={[styles.stageEmoji, { opacity: fadeOut, transform: [{ translateY: leapY }] }]}>🐓</Animated.Text>
          <Animated.Text style={[styles.stageEmoji, styles.absoluteTransition, { opacity: fadeIn }]}>🐉</Animated.Text>
        </View>
      );
    }

    return null;
  }

  function renderCharacter() {
    if (transition.active) {
      const animated = renderTransitionCharacter();
      if (animated) return animated;
    }

    if (stageIndex === 0) {
      return (
        <Animated.Text style={[styles.stageEmoji, { transform: [{ rotate: eggRotate }] }]}>{STAGE_EMOJI[stageIndex]}</Animated.Text>
      );
    }

    if (stageIndex === 1) {
      return (
        <View style={styles.hatchWrap}>
          <Animated.Text style={[styles.stageEmoji, { transform: [{ rotate: chickWobble }] }]}>🐣</Animated.Text>
          <View style={styles.shardRow}>
            <Text style={styles.shardMini}>◜</Text>
            <Text style={styles.shardMini}>◝</Text>
          </View>
        </View>
      );
    }

    if (stageIndex >= 2 && stageIndex <= 4) {
      return (
        <View style={styles.walkArea}>
          <Animated.Text style={[styles.stageEmoji, { transform: [{ translateX: walkX }, { translateY: walkBounce }] }]}>
            {STAGE_EMOJI[stageIndex]}
          </Animated.Text>
          <View style={styles.ground} />
        </View>
      );
    }

    return (
      <View style={styles.dragonWrap}>
        <Animated.Text style={[styles.stageEmoji, { transform: [{ translateX: flyX }, { translateY: flyY }] }]}>🐉</Animated.Text>
        {isRunning && secondsLeft <= 15 && secondsLeft > 0 && (
          <Animated.Text
            style={[
              styles.fire,
              {
                opacity: fireAnim,
                transform: [{ translateX: fireX }, { scale: fireScale }],
              },
            ]}
          >
            🔥💨
          </Animated.Text>
        )}
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={styles.center}>
        <View style={styles.characterZone}>{renderCharacter()}</View>

        <Text style={[styles.stageLabel, { color: theme.text }]}>{STAGE_LABELS[stageIndex]}</Text>
        <Text style={[styles.stageSub, { color: theme.sub }]}>세션이 진행될수록 캐릭터가 진화합니다</Text>

        <Text style={[styles.timer, { color: theme.text }]}>{formatTime(secondsLeft)}</Text>
        <Text style={[styles.sub, { color: theme.sub }]}>{isRunning ? '집중 러닝 중' : '준비되면 다시 시작'}</Text>

        <View style={styles.row}>
          <Pressable style={[styles.btn, { backgroundColor: theme.accent }]} onPress={() => (isRunning ? pauseTimer() : startTimer())}>
            <Text style={styles.btnText}>{isRunning ? '일시정지' : '재개'}</Text>
          </Pressable>

          <Pressable
            style={[styles.btn, styles.btnGhost]}
            onPress={() => {
              stopTimer('괜찮아. 다시 하면 돼.');
              router.back();
            }}
          >
            <Text style={[styles.btnText, styles.btnGhostText]}>중단</Text>
          </Pressable>
        </View>

        <Pressable style={styles.link} onPress={() => router.back()}>
          <Text style={[styles.linkText, { color: theme.sub }]}>홈으로 돌아가기</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 28 },
  characterZone: { width: 250, height: 160, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },

  stageEmoji: { fontSize: 110 },
  transitionWrap: { width: 240, height: 150, alignItems: 'center', justifyContent: 'center' },
  absoluteTransition: { position: 'absolute' },
  shard: { position: 'absolute', top: 86, fontSize: 28, color: '#9CA3AF' },
  groundTransition: { position: 'absolute', bottom: 30, left: 64, right: 64, height: 2, borderRadius: 999, backgroundColor: '#D1D5DB' },

  hatchWrap: { alignItems: 'center', justifyContent: 'center' },
  shardRow: { flexDirection: 'row', gap: 10, marginTop: -10 },
  shardMini: { fontSize: 18, color: '#9CA3AF' },

  walkArea: { width: 220, height: 120, alignItems: 'center', justifyContent: 'center' },
  ground: { position: 'absolute', bottom: 16, left: 20, right: 20, height: 2, borderRadius: 999, backgroundColor: '#D1D5DB' },

  dragonWrap: { width: 230, height: 130, alignItems: 'center', justifyContent: 'center' },
  fire: { position: 'absolute', fontSize: 34, top: 42 },

  stageLabel: { fontSize: 26, fontWeight: '800', letterSpacing: 0.4 },
  stageSub: { marginTop: 5, marginBottom: 14, fontSize: 13, fontWeight: '600' },

  timer: { fontSize: 88, fontWeight: '800', letterSpacing: 1.2 },
  sub: { marginTop: 10, fontWeight: '600' },

  row: { flexDirection: 'row', gap: 10, marginTop: 20 },
  btn: { paddingVertical: 14, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', minWidth: 118 },
  btnText: { color: '#fff', fontWeight: '700' },
  btnGhost: { backgroundColor: '#E5E7EB' },
  btnGhostText: { color: '#111' },

  link: { marginTop: 18, paddingVertical: 10, paddingHorizontal: 12 },
  linkText: { fontWeight: '700' },
});
