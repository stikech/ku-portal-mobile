import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/theme';
import { apiRequest } from '../api/client';
import type { ClubsResponse } from '../types/api';
import { Badge, Card, EmptyState, PrimaryButton, SectionLabel } from '../components/UI';
import { Icon } from '../components/Icon';

export function ClubsScreen() {
  const { colors } = useTheme();
  const [data, setData] = useState<ClubsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<ClubsResponse>('/clubs');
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

  const toggleJoin = async (id: string, apply: boolean) => {
    try {
      await apiRequest('/clubs/join', { method: 'POST', body: { id, on: apply } });
      await load();
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось обновить участие');
    }
  };

  const handleReq = async (id: string, uid: string, accept: boolean) => {
    try {
      await apiRequest('/clubs/request', { method: 'POST', body: { id, uid, accept } });
      await load();
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось обработать заявку');
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.page }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page, padding: 16 }}>
        <EmptyState icon="ball" title="Клубы недоступны" />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.page }}
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
    >
      {data.activity ? (
        <Card style={{ gap: 10 }}>
          <Text style={[styles.title, { color: colors.text }]}>Активность в клубах</Text>
          <View style={styles.statsRow}>
            <Badge text={`Часы: ${data.activity.totals.hours}`} tone="accent" />
            <Badge text={`Клубы: ${data.activity.totals.clubs}`} tone="ok" />
            <Badge text={`События: ${data.activity.totals.events}`} tone="neutral" />
          </View>
        </Card>
      ) : null}

      <SectionLabel title="Все клубы" />
      <View style={{ gap: 12 }}>
        {data.items.map((club) => (
          <Card key={club.id} style={{ gap: 10 }}>
            <View style={styles.clubHead}>
              <View style={[styles.iconBox, { backgroundColor: colors.accentDim }]}>
                <Icon name={club.icon === 'msg' ? 'chat' : club.icon || 'ball'} size={22} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.text }]}>{club.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>Участников: {club.members}</Text>
              </View>
              {club.joined ? <Badge text="Участник" tone="ok" /> : club.pending ? <Badge text="Заявка" tone="warn" /> : null}
            </View>

            <Text style={{ color: colors.text2, fontSize: 13, lineHeight: 19 }}>{club.desc}</Text>

            {club.manage && club.requests && club.requests.length > 0 ? (
              <View style={{ gap: 8, marginTop: 4 }}>
                <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>
                  Заявки на вступление ({club.requests.length}):
                </Text>
                {club.requests.map((rq) => (
                  <View key={rq.uid} style={[styles.reqRow, { backgroundColor: colors.card2 }]}>
                    <Text style={{ flex: 1, color: colors.text, fontWeight: '600' }}>{rq.fio}</Text>
                    <PrimaryButton title="Принять" tone="ok" onPress={() => handleReq(club.id, rq.uid, true)} />
                    <PrimaryButton title="Нет" tone="danger" onPress={() => handleReq(club.id, rq.uid, false)} />
                  </View>
                ))}
              </View>
            ) : null}

            {!club.manage && data.canJoin !== false ? (
              <PrimaryButton
                title={club.joined ? 'Выйти из клуба' : club.pending ? 'Отозвать заявку' : 'Подать заявку'}
                tone={club.joined ? 'danger' : club.pending ? 'ghost' : 'accent'}
                icon={club.joined || club.pending ? undefined : 'plus'}
                onPress={() => toggleJoin(club.id, !club.joined && !club.pending)}
              />
            ) : null}
          </Card>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 16, fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  clubHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  reqRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12 },
});
