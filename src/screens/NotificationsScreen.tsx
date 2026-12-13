import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import type { InboxItem } from '../types/api';
import { Badge, Card, EmptyState, PrimaryButton } from '../components/UI';

export function NotificationsScreen() {
  const { colors } = useTheme();
  const { refreshInboxCount } = useAuth();
  const [items, setItems] = useState<InboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<{ items: InboxItem[] }>('/inbox');
      setItems(res.items || []);
      await apiRequest('/inbox/read', { method: 'POST', body: {} }).catch(() => {});
      await refreshInboxCount();
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [refreshInboxCount]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const clearAll = async () => {
    await apiRequest('/inbox/clear', { method: 'POST', body: { scope: 'all' } }).catch(() => {});
    setItems([]);
    await refreshInboxCount();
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
      {items.length > 0 ? (
        <PrimaryButton title="Очистить всё" tone="ghost" icon="trash" onPress={clearAll} style={{ marginBottom: 12 }} />
      ) : null}

      {items.length === 0 ? (
        <EmptyState icon="bell" title="Уведомлений пока нет" />
      ) : (
        <View style={{ gap: 10 }}>
          {items.map((n) => (
            <Card key={n.id} style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15, flex: 1 }}>
                  {n.type === 'grade'
                    ? `Новая оценка: ${n.subject || ''} — ${n.score}`
                    : n.type === 'schedule'
                      ? `Расписание: ${n.subject || ''}`
                      : n.title || n.subject || 'Уведомление'}
                </Text>
                {!n.read ? <Badge text="Новое" tone="accent" /> : null}
              </View>
              {n.text ? <Text style={{ color: colors.text2, fontSize: 13 }}>{n.text}</Text> : null}
              <Text style={{ color: colors.muted, fontSize: 11 }}>
                {new Date(n.at).toLocaleString()}
              </Text>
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
});
