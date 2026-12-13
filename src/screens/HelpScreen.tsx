import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../theme/theme';
import { apiRequest } from '../api/client';
import type { HelpTicket } from '../types/api';
import { Badge, Card, EmptyState, PrimaryButton, SectionLabel } from '../components/UI';

const CATS = [
  { key: 'question', label: 'Вопрос' },
  { key: 'schedule', label: 'Расписание' },
  { key: 'tech', label: 'Технический сбой' },
  { key: 'other', label: 'Другое' },
];

export function HelpScreen() {
  const { colors } = useTheme();
  const [items, setItems] = useState<HelpTicket[]>([]);
  const [category, setCategory] = useState('question');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<{ items: HelpTicket[] }>('/help');
      setItems(res.items || []);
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

  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await apiRequest('/help', { method: 'POST', body: { category, text: text.trim() } });
      setText('');
      Alert.alert('Отправлено', 'Администратор ответит здесь и в уведомлениях');
      await load();
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось отправить обращение');
    } finally {
      setSending(false);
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
      <Card style={{ gap: 10 }}>
        <Text style={[styles.title, { color: colors.text }]}>Новое обращение</Text>
        <View style={styles.cats}>
          {CATS.map((c) => (
            <TouchableOpacity
              key={c.key}
              onPress={() => setCategory(c.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: category === c.key ? colors.accent : colors.card2,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text style={{ color: category === c.key ? '#fff' : colors.text, fontWeight: '700', fontSize: 12 }}>
                {c.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          placeholder="Опишите вопрос: группа, предмет, день недели..."
          placeholderTextColor={colors.muted}
          style={[styles.inp, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
        />
        <PrimaryButton title="Отправить" onPress={send} loading={sending} />
      </Card>

      <SectionLabel title="Мои обращения" />
      {items.length === 0 ? (
        <EmptyState icon="info" title="Обращений пока нет" />
      ) : (
        <View style={{ gap: 10 }}>
          {items.map((r) => (
            <Card key={r.id} style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>
                  {CATS.find((c) => c.key === r.category)?.label || r.category}
                </Text>
                <Badge
                  text={r.status === 'done' ? 'Решено' : r.status === 'work' ? 'В работе' : r.status === 'rejected' ? 'Отклонено' : 'Принято'}
                  tone={r.status === 'done' ? 'ok' : r.status === 'work' ? 'warn' : r.status === 'rejected' ? 'danger' : 'neutral'}
                />
              </View>
              <Text style={{ color: colors.text2, fontSize: 14 }}>{r.text}</Text>
              {r.reply ? (
                <View style={[styles.replyBox, { backgroundColor: colors.card2 }]}>
                  <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 12 }}>Ответ администрации</Text>
                  <Text style={{ color: colors.text, fontSize: 13, marginTop: 2 }}>{r.reply}</Text>
                </View>
              ) : null}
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
  title: { fontSize: 16, fontWeight: '800' },
  cats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  inp: { borderWidth: 1, borderRadius: 12, padding: 12, minHeight: 90, fontSize: 14, textAlignVertical: 'top' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  replyBox: { borderRadius: 12, padding: 10, marginTop: 4 },
});
