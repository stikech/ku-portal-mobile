import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../theme/theme';
import { apiRequest } from '../api/client';
import type { PollsResponse } from '../types/api';
import { Badge, Card, EmptyState, PrimaryButton, ProgressBar } from '../components/UI';

export function VotingScreen() {
  const { colors } = useTheme();
  const [data, setData] = useState<PollsResponse | null>(null);
  const [tab, setTab] = useState<'active' | 'closed'>('active');
  const [choices, setChoices] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<PollsResponse>('/polls');
      setData(res);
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

  const vote = async (id: string) => {
    const opt = choices[id];
    if (opt == null) return;
    try {
      await apiRequest('/polls/vote', { method: 'POST', body: { id, opt } });
      Alert.alert('Готово', 'Ваш голос учтён');
      await load();
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось проголосовать');
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.page }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const list = (data?.items || []).filter((p) => (tab === 'active') !== !!p.closed);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.page }}
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      <View style={[styles.tabs, { backgroundColor: colors.card2 }]}>
        <TouchableOpacity
          onPress={() => setTab('active')}
          style={[styles.tabBtn, tab === 'active' && { backgroundColor: colors.card }]}
        >
          <Text style={{ fontWeight: '700', color: tab === 'active' ? colors.text : colors.muted }}>Активные</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setTab('closed')}
          style={[styles.tabBtn, tab === 'closed' && { backgroundColor: colors.card }]}
        >
          <Text style={{ fontWeight: '700', color: tab === 'closed' ? colors.text : colors.muted }}>Завершённые</Text>
        </TouchableOpacity>
      </View>

      {list.length === 0 ? (
        <EmptyState icon="mic" title="Опросов пока нет" />
      ) : (
        <View style={{ gap: 12 }}>
          {list.map((p) => {
            const showResults = !!p.counts;
            const total = p.total || 0;
            return (
              <Card key={p.id} style={{ gap: 10 }}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.q, { color: colors.text }]}>{p.q}</Text>
                  {p.voted ? <Badge text="Проголосовано" tone="ok" /> : p.closed ? <Badge text="Завершён" tone="neutral" /> : null}
                </View>

                <View style={{ gap: 8 }}>
                  {p.opts.map((opt, idx) => {
                    if (showResults && p.counts) {
                      const pct = total ? Math.round((p.counts[idx] / total) * 100) : 0;
                      return (
                        <View key={idx} style={{ gap: 4 }}>
                          <View style={styles.rowBetween}>
                            <Text style={{ color: colors.text, fontWeight: '600', flex: 1 }}>{opt}</Text>
                            <Text style={{ color: colors.accent, fontWeight: '800' }}>
                              {pct}% ({p.counts[idx]})
                            </Text>
                          </View>
                          <ProgressBar value={pct} color={colors.accent} height={6} />
                        </View>
                      );
                    }
                    const selected = choices[p.id] === idx;
                    return (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => setChoices((prev) => ({ ...prev, [p.id]: idx }))}
                        style={[
                          styles.optBtn,
                          {
                            borderColor: selected ? colors.accent : colors.line,
                            backgroundColor: selected ? colors.accentDim : colors.card2,
                          },
                        ]}
                      >
                        <Text style={{ color: colors.text, fontWeight: selected ? '700' : '500' }}>{opt}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {!p.voted && !p.closed ? (
                  <PrimaryButton
                    title="Проголосовать"
                    disabled={choices[p.id] == null}
                    onPress={() => vote(p.id)}
                  />
                ) : null}
              </Card>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 16, paddingBottom: 32 },
  tabs: { flexDirection: 'row', borderRadius: 14, padding: 4, marginBottom: 14 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  q: { fontSize: 16, fontWeight: '800', flex: 1 },
  optBtn: { borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 12 },
});
