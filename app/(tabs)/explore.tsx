import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { THEMES, useAppStore } from '../../store';

export default function Explore() {
  const { state } = useAppStore();
  const theme = THEMES[state.selectedTheme];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.card, { backgroundColor: theme.card }]}>
        <Text style={[styles.title, { color: theme.text }]}>탐색</Text>
        <Text style={[styles.text, { color: theme.sub }]}>곧 통계/인사이트 기능이 추가될 예정이에요.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', borderRadius: 16, padding: 24 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  text: { fontSize: 14, fontWeight: '700' },
});
