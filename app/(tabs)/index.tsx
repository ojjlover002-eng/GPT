import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ALL_ANIMALS, THEMES, ThemeKey, formatTime, useAppStore } from '../../store';

const PRAISE = [
  '완벽보다 완료. 오늘도 한 칸 전진.',
  '짧게 몰입하고, 빠르게 회복해요.',
  '지금 10분이 하루 전체를 바꿔요.',
  '리듬만 유지하면 충분해요.',
  '작은 성공을 계속 쌓아가요.',
] as const;

type ToastAction = { label: string; to: '/collection' | '/themes' };
type ToastState = { text: string; actions?: ToastAction[] } | null;

const STAGE_LABELS = ['알 단계', '유아기', '탐색기', '성장기', '도약기', '완성기'] as const;
const STAGE_EMOJI = ['🥚', '🐣', '🐤', '🐥', '🐓', '🐉'] as const;

type Preset = 15 | 25 | 45;

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function xpNeeded(level: number) {
  return level * 30;
}

function getDayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function nextLockedAnimal(unlocked: string[]) {
  return ALL_ANIMALS.find((a) => !unlocked.includes(a));
}

function nextLockedTheme(unlocked: ThemeKey[]) {
  const keys = Object.keys(THEMES) as ThemeKey[];
  return keys.find((k) => !unlocked.includes(k));
}

function presetMeta(min: number) {
  if (min === 15) return { label: 'Sprint', emoji: '⚡' };
  if (min === 25) return { label: 'Flow', emoji: '🎯' };
  return { label: 'Deep', emoji: '🚀' };
}

export default function HomeScreen() {
  const {
    state,
    setState,
    isLoaded,
    isRunning,
    secondsLeft,
    startTimer,
    pauseTimer,
    stopTimer,
    toggleLifeMission,
    rerollLifeMissions,
    claimReward,
  } = useAppStore();

  const theme = THEMES[state.selectedTheme];

  const [countdown, setCountdown] = useState<number | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [toast, setToast] = useState<ToastState>(null);
  const toastRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [missionsCollapsed, setMissionsCollapsed] = useState(true);

  const floatAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.94)).current;

  const doneCount = useMemo(() => state.missions.filter((m) => m.done).length, [state.missions]);
  const canClaim = doneCount === 5;

  const stageIndex = useMemo(() => {
    const totalXp = state.xp + (state.level - 1) * 30;
    return clamp(Math.floor(totalXp / 20), 0, STAGE_LABELS.length - 1);
  }, [state.level, state.xp]);

  const progressRatio = useMemo(() => {
    const needed = xpNeeded(state.level);
    return clamp(state.xp / needed, 0, 1);
  }, [state.level, state.xp]);

  const praiseLine = useMemo(() => {
    if (canClaim) return '보상 획득 준비 완료';
    if (state.focusSessionsToday > 0) return `오늘 ${state.focusSessionsToday}세션 완료`;
    const seed = Array.from(getDayKey()).reduce((acc, c) => acc + c.charCodeAt(0), 0);
    return PRAISE[seed % PRAISE.length];
  }, [canClaim, state.focusSessionsToday]);

  const topAnimals = useMemo(() => {
    const unlocked = state.unlockedAnimals.slice(0, 3);
    while (unlocked.length < 3) unlocked.push(ALL_ANIMALS[unlocked.length]);
    return unlocked;
  }, [state.unlockedAnimals]);

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1700,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.quad),
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1700,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.quad),
        }),
      ]),
    );

    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1.04, duration: 900, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.96, duration: 900, useNativeDriver: true }),
      ]),
    );

    floatLoop.start();
    glowLoop.start();
    return () => {
      floatLoop.stop();
      glowLoop.stop();
    };
  }, [floatAnim, glowAnim]);

  useEffect(() => {
    return () => {
      if (toastRef.current) clearTimeout(toastRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  function showToast(text: string, actions: ToastAction[] = []) {
    if (toastRef.current) clearTimeout(toastRef.current);
    setToast({ text, actions: actions.length ? actions : undefined });
    toastRef.current = setTimeout(() => setToast(null), 2200);
  }

  function cancelCountdown() {
    setCountdown(null);
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
  }

  function startCountdownToFocus() {
    if (isRunning) return;

    setCountdown(3);
    let c = 3;

    if (countdownRef.current) clearInterval(countdownRef.current);

    countdownRef.current = setInterval(() => {
      c -= 1;
      if (c <= 0) {
        if (countdownRef.current) clearInterval(countdownRef.current);
        countdownRef.current = null;

        setCountdown(null);
        startTimer();
        router.push('/focus');
      } else {
        setCountdown(c);
      }
    }, 900);
  }

  function onReset() {
    cancelCountdown();
    stopTimer('다시 템포를 잡아보자.');
  }

  function onClaimReward() {
    if (!canClaim) return;

    const a = nextLockedAnimal(state.unlockedAnimals);
    const t = nextLockedTheme(state.unlockedThemes);

    const actions: ToastAction[] = [];
    if (a) actions.push({ label: '동물', to: '/collection' });
    if (t) actions.push({ label: '테마', to: '/themes' });

    if (a && t) showToast(`해금 완료 ${a} + ${t.toUpperCase()}`, actions);
    else if (a) showToast(`새 동물 해금 ${a}`, actions);
    else if (t) showToast(`새 테마 해금 ${t.toUpperCase()}`, actions);
    else showToast('보너스 XP +20', []);

    claimReward();
  }

  if (!isLoaded) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={styles.loadingWrap}>
          <Text style={{ fontWeight: '700', color: theme.text }}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <View style={styles.badgeRow}>
            {topAnimals.map((a, i) => (
              <View key={`${a}-${i}`} style={styles.animalChip}>
                <Text style={styles.animalChipText}>{a}</Text>
              </View>
            ))}
          </View>
          <Pressable style={styles.settingsBtn} onPress={() => router.push('/settings')}>
            <Text style={styles.settingsBtnText}>설정</Text>
          </Pressable>
        </View>

        <View style={[styles.heroCard, { backgroundColor: theme.card }]}>
          <View style={styles.heroHeaderRow}>
            <Text style={[styles.heroKicker, { color: theme.accent }]}>FOCUS QUEST</Text>
            <Text style={[styles.heroHint, { color: theme.sub }]}>{praiseLine}</Text>
          </View>

          <Animated.View
            style={[
              styles.petWrap,
              {
                transform: [
                  { translateY: floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -12] }) },
                  { scale: glowAnim },
                ],
              },
            ]}
          >
            <Text style={styles.petEmoji}>{STAGE_EMOJI[stageIndex]}</Text>
          </Animated.View>

          <Text style={[styles.heroTitle, { color: theme.text }]}>{STAGE_LABELS[stageIndex]}</Text>
          <Text style={[styles.heroSub, { color: theme.sub }]}>현재 캐릭터: {state.selectedAnimal}</Text>

          <View style={styles.statPills}>
            <View style={styles.statPill}><Text style={styles.statPillText}>Lv {state.level}</Text></View>
            <View style={styles.statPill}><Text style={styles.statPillText}>연속 {state.streak}일</Text></View>
            <View style={styles.statPill}><Text style={styles.statPillText}>세션 {state.focusSessionsToday}</Text></View>
          </View>

          <View style={styles.xpTrack}>
            <View style={[styles.xpFill, { width: `${Math.round(progressRatio * 100)}%`, backgroundColor: theme.accent }]} />
          </View>
          <Text style={[styles.xpText, { color: theme.sub }]}>XP {state.xp}/{xpNeeded(state.level)}</Text>
        </View>

        <View style={[styles.timerCard, { backgroundColor: theme.card }]}>
          <View style={styles.presetRow}>
            {[15, 25, 45].map((min) => {
              const active = state.focusPresetMinutes === min;
              const m = presetMeta(min);
              return (
                <Pressable
                  key={min}
                  style={[styles.preset, active && { backgroundColor: theme.accent }]}
                  onPress={() => setState((s) => ({ ...s, focusPresetMinutes: min as Preset }))}
                >
                  <Text style={[styles.presetEmoji, active && styles.activeText]}>{m.emoji}</Text>
                  <Text style={[styles.presetLabel, active && styles.activeText]}>{m.label}</Text>
                  <Text style={[styles.presetMin, active && styles.activeText]}>{min}m</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.clock, { color: theme.text }]}>{formatTime(secondsLeft)}</Text>

          <View style={styles.actionRow}>
            <Pressable
              style={[styles.startBtn, { backgroundColor: theme.accent }]}
              onPress={() => (isRunning ? pauseTimer() : startCountdownToFocus())}
            >
              <Text style={styles.startBtnText}>{isRunning ? '일시정지' : '집중 시작'}</Text>
            </Pressable>
            <Pressable style={styles.resetBtn} onPress={onReset}>
              <Text style={styles.resetBtnText}>리셋</Text>
            </Pressable>
          </View>

          {isRunning && (
            <Pressable style={styles.focusLink} onPress={() => router.push('/focus')}>
              <Text style={[styles.focusLinkText, { color: theme.accent }]}>집중모드 전체 화면으로 이동</Text>
            </Pressable>
          )}
        </View>

        <View style={[styles.missionCard, { backgroundColor: theme.card }]}>
          <Pressable style={styles.missionHeader} onPress={() => setMissionsCollapsed((prev) => !prev)}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>오늘의 퀘스트 {doneCount}/5</Text>
            <Text style={[styles.foldText, { color: theme.sub }]}>{missionsCollapsed ? '열기' : '접기'}</Text>
          </Pressable>

          {!missionsCollapsed && (
            <>
              {state.missions.map((m) => (
                <Pressable
                  key={m.id}
                  style={styles.missionRow}
                  disabled={m.type === 'focus'}
                  onPress={() => toggleLifeMission(m.id)}
                >
                  <Text style={styles.check}>{m.done ? '✅' : '⬜️'}</Text>
                  <Text style={[styles.missionText, { color: theme.text }, m.done && styles.done]}>
                    {m.title}
                    {m.type === 'focus' ? ' (타이머)' : ''}
                  </Text>
                </Pressable>
              ))}

              <View style={styles.actionRow}>
                <Pressable
                  style={[styles.resetBtn, state.rerollsLeft <= 0 && { opacity: 0.45 }]}
                  disabled={state.rerollsLeft <= 0}
                  onPress={() => {
                    rerollLifeMissions();
                    showToast('생활 퀘스트를 새로 뽑았어요');
                  }}
                >
                  <Text style={styles.resetBtnText}>리롤 {state.rerollsLeft}/1</Text>
                </Pressable>

                <Pressable style={styles.resetBtn} onPress={() => showToast('다음 업데이트에서 추가됩니다')}>
                  <Text style={styles.resetBtnText}>다시 받기</Text>
                </Pressable>
              </View>
            </>
          )}

          <Pressable
            style={[styles.claimBtn, { backgroundColor: canClaim ? '#111827' : '#D1D5DB' }]}
            disabled={!canClaim}
            onPress={onClaimReward}
          >
            <Text style={styles.claimText}>{canClaim ? '보상 받기' : '5개 완료 시 보상 해금'}</Text>
          </Pressable>

          <View style={styles.actionRow}>
            <Pressable style={styles.resetBtn} onPress={() => router.push('/collection')}>
              <Text style={styles.resetBtnText}>동물 컬렉션</Text>
            </Pressable>
            <Pressable style={styles.resetBtn} onPress={() => router.push('/themes')}>
              <Text style={styles.resetBtnText}>테마 컬렉션</Text>
            </Pressable>
          </View>
        </View>

        <Modal visible={Boolean(countdown)} transparent animationType="fade">
          <View style={styles.overlay}>
            <View style={styles.countCircle}>
              <Text style={styles.countText}>{countdown ?? ''}</Text>
            </View>
            <Text style={styles.countHint}>집중 모드 시작</Text>
          </View>
        </Modal>

        <Modal visible={Boolean(toast)} transparent animationType="fade">
          <View style={styles.toastOverlay}>
            <View style={styles.toastBox}>
              <Text style={styles.toastText}>{toast?.text ?? ''}</Text>
              {toast?.actions?.length ? (
                <View style={styles.toastButtonRow}>
                  {toast.actions.map((a) => (
                    <Pressable
                      key={a.to}
                      style={styles.toastButton}
                      onPress={() => {
                        setToast(null);
                        router.push(a.to);
                      }}
                    >
                      <Text style={styles.toastButtonText}>{a.label}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        </Modal>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 18 },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingTop: 12, paddingBottom: 28, gap: 12 },

  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badgeRow: { flexDirection: 'row', gap: 7 },
  animalChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E7EAF0',
  },
  animalChipText: { fontSize: 18 },
  settingsBtn: { backgroundColor: '#111827', paddingHorizontal: 13, paddingVertical: 9, borderRadius: 999 },
  settingsBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },

  heroCard: { borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#ECEFF5' },
  heroHeaderRow: { marginBottom: 6 },
  heroKicker: { fontSize: 11, fontWeight: '800', letterSpacing: 1.1 },
  heroHint: { marginTop: 4, fontSize: 13, fontWeight: '600' },
  petWrap: { alignSelf: 'center', marginTop: 2 },
  petEmoji: { fontSize: 132 },
  heroTitle: { textAlign: 'center', fontSize: 28, fontWeight: '800', marginTop: -2 },
  heroSub: { textAlign: 'center', fontSize: 13, marginTop: 4, fontWeight: '500' },

  statPills: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: 12, marginBottom: 12 },
  statPill: { backgroundColor: '#F3F4F6', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  statPillText: { color: '#374151', fontWeight: '700', fontSize: 12 },

  xpTrack: { height: 12, borderRadius: 999, backgroundColor: '#E5E7EB', overflow: 'hidden' },
  xpFill: { height: '100%', borderRadius: 999 },
  xpText: { marginTop: 8, textAlign: 'center', fontWeight: '600', fontSize: 12 },

  timerCard: { borderRadius: 20, padding: 14, borderWidth: 1, borderColor: '#ECEFF5' },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  preset: { flex: 1, backgroundColor: '#F3F4F6', borderRadius: 12, paddingVertical: 9, alignItems: 'center' },
  presetEmoji: { fontSize: 14 },
  presetLabel: { marginTop: 2, fontSize: 11, color: '#4B5563', fontWeight: '700' },
  presetMin: { marginTop: 2, fontSize: 13, color: '#111827', fontWeight: '800' },
  activeText: { color: '#fff' },

  clock: { textAlign: 'center', fontSize: 56, fontWeight: '800', letterSpacing: 1, marginBottom: 8 },

  actionRow: { flexDirection: 'row', gap: 10 },
  startBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  startBtnText: { color: '#fff', fontWeight: '800' },
  resetBtn: { flex: 1, backgroundColor: '#F3F4F6', paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  resetBtnText: { color: '#374151', fontWeight: '700' },

  focusLink: { marginTop: 10, alignItems: 'center' },
  focusLinkText: { fontWeight: '700', fontSize: 12 },

  missionCard: { borderRadius: 20, padding: 14, borderWidth: 1, borderColor: '#ECEFF5' },
  missionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontWeight: '800', fontSize: 15, marginBottom: 8 },
  foldText: { fontWeight: '600', fontSize: 12 },

  missionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7 },
  check: { width: 28, fontSize: 17 },
  missionText: { flex: 1, fontSize: 15 },
  done: { color: '#6B7280', textDecorationLine: 'line-through' },

  claimBtn: { borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 10, marginBottom: 10 },
  claimText: { color: '#fff', fontWeight: '800' },

  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.32)' },
  countCircle: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#111827', alignItems: 'center', justifyContent: 'center' },
  countText: { color: '#fff', fontWeight: '800', fontSize: 52 },
  countHint: { color: '#fff', fontWeight: '700', marginTop: 12 },

  toastOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.2)' },
  toastBox: { backgroundColor: '#111827', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center' },
  toastText: { color: '#fff', fontWeight: '700' },
  toastButtonRow: { marginTop: 10, flexDirection: 'row', gap: 10 },
  toastButton: { backgroundColor: '#fff', paddingVertical: 9, paddingHorizontal: 12, borderRadius: 8 },
  toastButtonText: { color: '#111827', fontWeight: '700' },
});
