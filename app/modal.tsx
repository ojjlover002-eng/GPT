import { Link } from 'expo-router';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';

export default function ModalScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>안내</Text>
        <Text style={styles.text}>필요한 순간에만 알림을 보여주는 모달 화면입니다.</Text>
        <Link href="/" dismissTo style={styles.link}>
          홈으로 이동
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#F8F6F2' },
  card: { width: '100%', borderRadius: 16, padding: 20, backgroundColor: '#FFFFFF' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  text: { fontSize: 14, color: '#4B5563', fontWeight: '700' },
  link: { marginTop: 14, color: '#111827', fontWeight: '700' },
});
