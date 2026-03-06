import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { ALL_ANIMALS, THEMES, useAppStore } from '../store';

export default function CollectionScreen() {
  const { state, setAnimal } = useAppStore();
  const theme = THEMES[state.selectedTheme];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <Text style={[styles.title, { color: theme.text }]}>동물 컬렉션</Text>
      <Text style={[styles.subtitle, { color: theme.sub }]}>해금 {state.unlockedAnimals.length} / {ALL_ANIMALS.length}</Text>

      <View style={styles.grid}>
        {ALL_ANIMALS.map((animal) => {
          const unlocked = state.unlockedAnimals.includes(animal);
          const active = unlocked && state.selectedAnimal === animal;

          return (
            <Pressable
              key={animal}
              style={[
                styles.card,
                { backgroundColor: theme.card },
                active && { borderColor: theme.accent, borderWidth: 2 },
                !unlocked && styles.locked,
              ]}
              onPress={() => unlocked && setAnimal(animal)}
              disabled={!unlocked}
            >
              <Text style={styles.emoji}>{animal}</Text>
              <Text style={[styles.caption, { color: active ? theme.accent : theme.sub }]}>
                {unlocked ? (active ? '선택됨' : '선택 가능') : '🔒 잠김'}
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
  card: { width: 104, height: 112, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  locked: { opacity: 0.35 },
  emoji: { fontSize: 42 },
  caption: { marginTop: 8, fontSize: 12, fontWeight: '700' },
});
