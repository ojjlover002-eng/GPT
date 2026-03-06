import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { THEMES, ThemeKey, useAppStore } from '../store';

export default function ThemesScreen() {
  const { state, setTheme } = useAppStore();
  const keys = Object.keys(THEMES) as ThemeKey[];
  const activeTheme = THEMES[state.selectedTheme];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activeTheme.bg }]}>
      <Text style={[styles.title, { color: activeTheme.text }]}>테마 컬렉션</Text>
      <Text style={[styles.subtitle, { color: activeTheme.sub }]}>해금 {state.unlockedThemes.length} / {keys.length}</Text>

      <View style={styles.grid}>
        {keys.map((k) => {
          const unlocked = state.unlockedThemes.includes(k);
          const active = unlocked && state.selectedTheme === k;

          return (
            <Pressable
              key={k}
              style={[
                styles.card,
                { backgroundColor: THEMES[k].card },
                active && { borderColor: THEMES[k].accent, borderWidth: 2 },
                !unlocked && styles.cardLocked,
              ]}
              onPress={() => unlocked && setTheme(k)}
              disabled={!unlocked}
            >
              <View style={[styles.swatch, { backgroundColor: THEMES[k].bg }]} />
              <Text style={[styles.name, { color: activeTheme.text }]}>{k.toUpperCase()}</Text>
              <Text style={[styles.caption, { color: active ? THEMES[k].accent : activeTheme.sub }]}>
                {unlocked ? (active ? '선택됨' : '선택') : '🔒 잠김'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { marginTop: 10, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  subtitle: { marginTop: 6, fontSize: 13, textAlign: 'center', marginBottom: 16, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  card: { width: 140, borderRadius: 16, padding: 14 },
  cardLocked: { opacity: 0.35 },
  swatch: { width: '100%', height: 36, borderRadius: 14, marginBottom: 10 },
  name: { fontSize: 14, fontWeight: '700' },
  caption: { marginTop: 6, fontSize: 12, fontWeight: '700' },
});
