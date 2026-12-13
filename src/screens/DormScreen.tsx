import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../theme/theme';
import { apiRequest } from '../api/client';
import type { DormResponse } from '../types/api';
import { Badge, Card, EmptyState, PrimaryButton, SectionLabel } from '../components/UI';

const STATUS_MAP = {
  new: { label: 'Принята', tone: 'neutral' as const },
  work: { label: 'В работе', tone: 'warn' as const },
  done: { label: 'Выполнена', tone: 'ok' as const },
  rejected: { label: 'Отклонена', tone: 'danger' as const },
};

export function DormScreen() {
  const { colors } = useTheme();
  const [data, setData] = useState<DormResponse | null>(null);
  const [tab, setTab] = useState<'news' | 'req'>('news');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Student form
  const [kind, setKind] = useState<'repair' | 'complaint' | 'request'>('repair');
  const [room, setRoom] = useState('');
  const [text, setText] = useState('');
  const [anon, setAnon] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<DormResponse>('/dorm');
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

  const sendRequest = async () => {
    if (!text.trim()) {
      Alert.alert('Заполните текст', 'Опишите вашу заявку или обращение');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/dorm/request', {
        method: 'POST',
        body: { kind, room: room.trim(), text: text.trim(), anon: kind === 'complaint' && anon },
      });
      setText('');
      setRoom('');
      Alert.alert('Отправлено', 'Обращение принято администрацией общежития');
      await load();
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось отправить обращение');
    } finally {
      setSubmitting(false);
    }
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
      <View style={[styles.tabs, { backgroundColor: colors.card2 }]}>
        <TouchableOpacity
          onPress={() => setTab('news')}
          style={[styles.tabBtn, tab === 'news' && { backgroundColor: colors.card }]}
        >
          <Text style={{ fontWeight: '700', color: tab === 'news' ? colors.text : colors.muted }}>Новости</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setTab('req')}
          style={[styles.tabBtn, tab === 'req' && { backgroundColor: colors.card }]}
        >
          <Text style={{ fontWeight: '700', color: tab === 'req' ? colors.text : colors.muted }}>
            Жалобы и ремонт
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'news' ? (
        <View style={{ gap: 12 }}>
          {(data?.news || []).length === 0 ? (
            <EmptyState icon="building" title="Новостей пока нет" />
          ) : (
            data!.news.map((n) => (
              <Card key={n.id} style={{ gap: 6 }}>
                <Badge
                  text={n.tag === 'important' ? 'Важно' : n.tag === 'event' ? 'Событие' : 'Инфо'}
                  tone={n.tag === 'important' ? 'danger' : n.tag === 'event' ? 'ok' : 'accent'}
                />
                <Text style={[styles.title, { color: colors.text }]}>{n.title}</Text>
                {n.text ? <Text style={{ color: colors.text2, fontSize: 14, lineHeight: 20 }}>{n.text}</Text> : null}
              </Card>
            ))
          )}
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {!data?.staff ? (
            <Card style={{ gap: 10 }}>
              <Text style={[styles.title, { color: colors.text }]}>Новое обращение</Text>
              <View style={styles.rowGap}>
                {(
                  [
                    ['repair', 'Ремонт'],
                    ['complaint', 'Жалоба'],
                    ['request', 'Запрос'],
                  ] as const
                ).map(([k, lbl]) => (
                  <TouchableOpacity
                    key={k}
                    onPress={() => setKind(k)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: kind === k ? colors.accent : colors.card2,
                        borderColor: colors.line,
                      },
                    ]}
                  >
                    <Text style={{ color: kind === k ? '#fff' : colors.text, fontWeight: '700', fontSize: 13 }}>
                      {lbl}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TextInput
                value={room}
                onChangeText={setRoom}
                placeholder="Номер комнаты"
                placeholderTextColor={colors.muted}
                style={[styles.inp, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
              />
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                numberOfLines={3}
                placeholder="Опишите проблему или запрос"
                placeholderTextColor={colors.muted}
                style={[styles.inp, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2, minHeight: 80 }]}
              />
              {kind === 'complaint' ? (
                <View style={styles.switchRow}>
                  <Text style={{ color: colors.text }}>Отправить анонимно</Text>
                  <Switch value={anon} onValueChange={setAnon} />
                </View>
              ) : null}
              <PrimaryButton title="Отправить" onPress={sendRequest} loading={submitting} />
            </Card>
          ) : null}

          <SectionLabel title={data?.staff ? 'Обращения студентов' : 'Мои обращения'} />
          {(data?.requests || []).length === 0 ? (
            <EmptyState icon="msg" title="Обращений пока нет" />
          ) : (
            data!.requests.map((r) => {
              const st = STATUS_MAP[r.status] || STATUS_MAP.new;
              return (
                <Card key={r.id} style={{ gap: 6 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.title, { color: colors.text }]}>
                      {r.kind === 'repair' ? 'Ремонт' : r.kind === 'complaint' ? 'Жалоба' : 'Запрос'}
                      {r.room ? ` · Комн. ${r.room}` : ''}
                    </Text>
                    <Badge text={st.label} tone={st.tone} />
                  </View>
                  <Text style={{ color: colors.text2, fontSize: 14 }}>{r.text}</Text>
                  {r.reply ? (
                    <View style={[styles.replyBox, { backgroundColor: colors.card2 }]}>
                      <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 12 }}>Ответ администрации</Text>
                      <Text style={{ color: colors.text, fontSize: 13, marginTop: 2 }}>{r.reply}</Text>
                    </View>
                  ) : null}
                </Card>
              );
            })
          )}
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
  title: { fontSize: 16, fontWeight: '800' },
  rowGap: { flexDirection: 'row', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chip: { flex: 1, paddingVertical: 9, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  inp: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  replyBox: { borderRadius: 12, padding: 10, marginTop: 4 },
});
