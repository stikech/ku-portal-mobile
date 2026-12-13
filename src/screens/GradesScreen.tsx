import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme, scoreTone } from '../theme/theme';
import { apiRequest } from '../api/client';
import type { GradeItem } from '../types/api';
import { Card, EmptyState, ScoreRing } from '../components/UI';

export function GradesScreen() {
  const { colors } = useTheme();
  const [items, setItems] = useState<GradeItem[]>([]);
  const [avg, setAvg] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<{ items: GradeItem[]; avg: number | null }>('/grades');
      setItems((res.items || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))));
      setAvg(res.avg ?? null);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.page }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.page }}
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      <Card style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Средний балл</Text>
          <Text style={[styles.heroSub, { color: colors.muted }]}>Всего оценок: {items.length}</Text>
        </View>
        <ScoreRing score={avg} size={82} strokeWidth={7} />
      </Card>

      {items.length === 0 ? (
        <View style={{ marginTop: 14 }}>
          <EmptyState icon="book" title="Оценок пока нет" />
        </View>
      ) : (
        <View style={{ gap: 10, marginTop: 14 }}>
          {items.map((g) => (
            <Card key={g.id} style={styles.row}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={[styles.subj, { color: colors.text }]}>{g.subject}</Text>
                <Text style={[styles.meta, { color: colors.muted }]}>
                  {g.teacher} · {g.date}
                </Text>
              </View>
              <View
                style={[
                  styles.scoreBadge,
                  { backgroundColor: colors.card2, borderColor: scoreTone(g.score, colors) },
                ]}
              >
                <Text style={[styles.scoreVal, { color: scoreTone(g.score, colors) }]}>{g.score}</Text>
              </View>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 16, paddingBottom: 32 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroTitle: { fontSize: 19, fontWeight: '800' },
  heroSub: { fontSize: 13, marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center' },
  subj: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 3 },
  scoreBadge: {
    minWidth: 48,
    height: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  scoreVal: { fontSize: 17, fontWeight: '800' },
});
