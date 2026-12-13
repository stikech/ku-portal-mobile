import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { useI18n, WEEKDAYS_SHORT } from '../i18n/i18n';
import { apiRequest } from '../api/client';
import type { LessonItem, TeacherGroup, TeacherSubject } from '../types/api';
import { Badge, Card, EmptyState, PrimaryButton } from '../components/UI';
import { Icon } from '../components/Icon';

export function ScheduleScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { lang } = useI18n();

  const todayIdx = Math.min(5, (new Date().getDay() + 6) % 7);
  const [selectedDay, setSelectedDay] = useState<number>(todayIdx);
  const [items, setItems] = useState<LessonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Teacher add lesson modal
  const [addOpen, setAddOpen] = useState(false);
  const [subjects, setSubjects] = useState<TeacherSubject[]>([]);
  const [groups, setGroups] = useState<TeacherGroup[]>([]);
  const [subjectId, setSubjectId] = useState('');
  const [group, setGroup] = useState('');
  const [type, setType] = useState('Лек.');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [room, setRoom] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<{ items: LessonItem[] }>('/schedule');
      setItems(res.items || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    if (user?.role === 'teacher') {
      Promise.all([
        apiRequest<{ items: TeacherSubject[] }>('/teacher/subjects'),
        apiRequest<{ items: TeacherGroup[] }>('/teacher/groups'),
      ])
        .then(([s, g]) => {
          setSubjects(s.items || []);
          setGroups(g.items || []);
          if (s.items?.[0]) setSubjectId(s.items[0].id);
          if (g.items?.[0]) setGroup(g.items[0].group);
        })
        .catch(() => {});
    }
  }, [load, user?.role]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleAddLesson = async () => {
    if (!subjectId || !group) {
      Alert.alert('Ошибка', 'Выберите предмет и группу');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/teacher/schedule', {
        method: 'POST',
        body: { subjectId, group, type, day: selectedDay, startTime, endTime, room },
      });
      setAddOpen(false);
      setRoom('');
      await load();
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось добавить занятие');
    } finally {
      setSaving(false);
    }
  };

  const dayItems = items.filter((x) => x.day === selectedDay);
  const days = WEEKDAYS_SHORT[lang].slice(0, 6);

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      {/* Day selector strip */}
      <View style={[styles.dayStrip, { backgroundColor: colors.card, borderBottomColor: colors.line }]}>
        {days.map((label, idx) => {
          const on = idx === selectedDay;
          const count = items.filter((x) => x.day === idx).length;
          return (
            <TouchableOpacity
              key={idx}
              onPress={() => setSelectedDay(idx)}
              style={[
                styles.dayChip,
                { backgroundColor: on ? colors.accent : colors.card2 },
              ]}
            >
              <Text style={[styles.dayLabel, { color: on ? '#fff' : colors.text }]}>{label}</Text>
              <Text style={[styles.dayCount, { color: on ? 'rgba(255,255,255,0.85)' : colors.muted }]}>
                {count}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
        >
          {user?.role === 'teacher' ? (
            <PrimaryButton
              title="Добавить занятие"
              icon="plus"
              onPress={() => setAddOpen(true)}
              style={{ marginBottom: 14 }}
            />
          ) : null}

          {dayItems.length === 0 ? (
            <EmptyState icon="calendar" title="В этот день занятий нет" />
          ) : (
            <View style={{ gap: 12 }}>
              {dayItems.map((lesson) => (
                <Card
                  key={lesson.id}
                  style={{ borderLeftWidth: 4, borderLeftColor: colors.accent, gap: 6 }}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.time, { color: colors.accent }]}>
                      {lesson.start} – {lesson.end}
                    </Text>
                    <Badge text={lesson.type || 'Занятие'} tone="accent" />
                  </View>
                  <Text style={[styles.subj, { color: colors.text }]}>{lesson.subject}</Text>
                  <View style={styles.metaRow}>
                    {lesson.room ? (
                      <Text style={[styles.meta, { color: colors.muted }]}>
                        Ауд.: {lesson.room}
                      </Text>
                    ) : null}
                    {user?.role === 'teacher' && lesson.group ? (
                      <Badge text={lesson.group} tone="neutral" />
                    ) : lesson.teacher ? (
                      <Text style={[styles.meta, { color: colors.muted }]}>{lesson.teacher}</Text>
                    ) : null}
                  </View>
                </Card>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* Teacher Add Lesson Modal */}
      <Modal visible={addOpen} transparent animationType="slide" onRequestClose={() => setAddOpen(false)}>
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Новое занятие ({days[selectedDay]})</Text>
              <TouchableOpacity onPress={() => setAddOpen(false)}>
                <Icon name="x" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.lbl, { color: colors.muted }]}>Предмет</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
              {subjects.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  onPress={() => setSubjectId(s.id)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: subjectId === s.id ? colors.accent : colors.card2,
                      borderColor: colors.line,
                    },
                  ]}
                >
                  <Text style={{ color: subjectId === s.id ? '#fff' : colors.text, fontWeight: '600' }}>
                    {s.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={[styles.lbl, { color: colors.muted }]}>Группа</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
              {groups.map((g) => (
                <TouchableOpacity
                  key={g.group}
                  onPress={() => setGroup(g.group)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: group === g.group ? colors.accent : colors.card2,
                      borderColor: colors.line,
                    },
                  ]}
                >
                  <Text style={{ color: group === g.group ? '#fff' : colors.text, fontWeight: '600' }}>
                    {g.group}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={[styles.lbl, { color: colors.muted }]}>Тип</Text>
            <View style={styles.rowGap}>
              {['Лек.', 'Практ.', 'Лаб.'].map((tp) => (
                <TouchableOpacity
                  key={tp}
                  onPress={() => setType(tp)}
                  style={[
                    styles.pill,
                    { backgroundColor: type === tp ? colors.accent : colors.card2, borderColor: colors.line },
                  ]}
                >
                  <Text style={{ color: type === tp ? '#fff' : colors.text, fontWeight: '600' }}>{tp}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.rowGap}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.lbl, { color: colors.muted }]}>Начало</Text>
                <TextInput
                  value={startTime}
                  onChangeText={setStartTime}
                  style={[styles.inp, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.lbl, { color: colors.muted }]}>Конец</Text>
                <TextInput
                  value={endTime}
                  onChangeText={setEndTime}
                  style={[styles.inp, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
                />
              </View>
            </View>

            <Text style={[styles.lbl, { color: colors.muted }]}>Аудитория</Text>
            <TextInput
              value={room}
              onChangeText={setRoom}
              placeholder="Например: Аудитория 101"
              placeholderTextColor={colors.muted}
              style={[styles.inp, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
            />

            <PrimaryButton title="Сохранить" onPress={handleAddLesson} loading={saving} style={{ marginTop: 14 }} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dayStrip: { flexDirection: 'row', padding: 10, gap: 6, borderBottomWidth: 1 },
  dayChip: { flex: 1, borderRadius: 12, paddingVertical: 8, alignItems: 'center' },
  dayLabel: { fontSize: 13, fontWeight: '800' },
  dayCount: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  scroll: { padding: 16, paddingBottom: 32 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap: { flexDirection: 'row', gap: 10 },
  time: { fontSize: 15, fontWeight: '800' },
  subj: { fontSize: 16, fontWeight: '800' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 2 },
  meta: { fontSize: 13 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 8 },
  lbl: { fontSize: 12, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  pill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, marginRight: 8 },
  inp: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
});
