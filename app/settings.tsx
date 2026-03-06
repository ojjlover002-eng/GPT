import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { AppState, THEMES, ThemeKey, defaultMissions, useAppStore } from '../store';

const STORAGE_KEY = 'MISSION_FOCUS_STATE_V3';

export default function SettingsScreen() {
  const { state, setState } = useAppStore();
  const theme = THEMES[state.selectedTheme];

  async function devReset() {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setState((s) => ({
      ...s,
      level: 1,
      xp: 0,
      focusPresetMinutes: 25,
      selectedTheme: 'oat',
      unlockedThemes: ['oat'],
      selectedAnimal: '🐰',
      unlockedAnimals: ['🐰'],
      missions: defaultMissions(25),
      focusSessionsToday: 0,
      streak: 0,
      lastStreakDayKey: '',
      rerollsLeft: 1,
      timerEndAtMs: null,
    }));
  }

  async function devSeed() {
    const today = new Date().toISOString().slice(0, 10);

    const sample: AppState = {
      ...state,
      level: 3,
      xp: 10,
      focusPresetMinutes: 25,
      selectedTheme: 'mint' as ThemeKey,
      unlockedThemes: ['oat', 'mint'],
      selectedAnimal: '🦊',
      unlockedAnimals: ['🐰', '🐱', '🦊', '🐶'],
      focusSessionsToday: 1,
      streak: 3,
      lastDayKey: today,
      lastStreakDayKey: today,
      rerollsLeft: 1,
      timerEndAtMs: null,
      missions: defaultMissions(25),
    };

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(sample));
    setState(() => sample);
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <Text style={[styles.title, { color: theme.text }]}>설정</Text>
      <Text style={[styles.subtitle, { color: theme.sub }]}>환경과 테스트 도구를 관리해요</Text>

      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <Text style={[styles.label, { color: theme.sub }]}>토글</Text>

        <View style={styles.row}>
          <Text style={[styles.itemText, { color: theme.text }]}>사운드</Text>
          <Pressable
            style={[styles.toggle, state.soundEnabled && styles.toggleOn]}
            onPress={() => setState((s) => ({ ...s, soundEnabled: !s.soundEnabled }))}
          >
            <Text style={[styles.toggleText, state.soundEnabled && styles.toggleTextOn]}>{state.soundEnabled ? 'ON' : 'OFF'}</Text>
          </Pressable>
        </View>

        <View style={styles.row}>
          <Text style={[styles.itemText, { color: theme.text }]}>진동</Text>
          <Pressable
            style={[styles.toggle, state.hapticsEnabled && styles.toggleOn]}
            onPress={() => setState((s) => ({ ...s, hapticsEnabled: !s.hapticsEnabled }))}
          >
            <Text style={[styles.toggleText, state.hapticsEnabled && styles.toggleTextOn]}>{state.hapticsEnabled ? 'ON' : 'OFF'}</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <Text style={[styles.label, { color: theme.sub }]}>개발</Text>

        <Pressable style={[styles.btn, { backgroundColor: theme.accent }]} onPress={devSeed}>
          <Text style={styles.btnText}>샘플 데이터 넣기</Text>
        </Pressable>

        <Pressable style={[styles.btn, styles.btnGhost]} onPress={devReset}>
          <Text style={[styles.btnText, styles.btnGhostText]}>데이터 초기화</Text>
        </Pressable>

        <Text style={[styles.hint, { color: theme.sub }]}>* 출시 전에는 개발 섹션을 숨기는 것을 권장합니다.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { marginTop: 10, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  subtitle: { marginTop: 6, fontSize: 13, textAlign: 'center', marginBottom: 14, fontWeight: '700' },
  card: { borderRadius: 16, padding: 16, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  itemText: { fontSize: 15, fontWeight: '700' },
  toggle: { width: 72, paddingVertical: 10, borderRadius: 14, backgroundColor: '#F3F4F6', alignItems: 'center' },
  toggleOn: { backgroundColor: '#111827' },
  toggleText: { fontWeight: '700', color: '#111827' },
  toggleTextOn: { color: '#fff' },
  btn: { marginTop: 12, paddingVertical: 12, borderRadius: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  btnGhost: { backgroundColor: '#F3F4F6' },
  btnGhostText: { color: '#111827' },
  hint: { marginTop: 10, fontSize: 12, fontWeight: '600' },
});
