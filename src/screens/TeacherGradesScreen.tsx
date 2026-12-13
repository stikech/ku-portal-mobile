import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../theme/theme';
import { apiRequest } from '../api/client';
import type { TeacherGroup, TeacherStudent, TeacherSubject } from '../types/api';
import { Card, PrimaryButton, SectionLabel } from '../components/UI';

export function TeacherGradesScreen() {
  const { colors } = useTheme();

  const [subjects, setSubjects] = useState<TeacherSubject[]>([]);
  const [groups, setGroups] = useState<TeacherGroup[]>([]);
  const [students, setStudents] = useState<TeacherStudent[]>([]);
  const [subjectId, setSubjectId] = useState('');
  const [group, setGroup] = useState('');
  const [week, setWeek] = useState(10);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [newSubjName, setNewSubjName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadBase = useCallback(async () => {
    setLoading(true);
    try {
      const [s, g] = await Promise.all([
        apiRequest<{ items: TeacherSubject[] }>('/teacher/subjects'),
        apiRequest<{ items: TeacherGroup[] }>('/teacher/groups'),
      ]);
      setSubjects(s.items || []);
      setGroups(g.items || []);
      if (s.items?.[0]) setSubjectId((prev) => prev || s.items[0].id);
      if (g.items?.[0]) setGroup((prev) => prev || g.items[0].group);
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  useEffect(() => {
    if (!group) return;
    apiRequest<{ items: TeacherStudent[] }>(`/teacher/students?group=${encodeURIComponent(group)}`)
      .then((res) => setStudents(res.items || []))
      .catch(() => setStudents([]));
  }, [group]);

  const submitGrade = async (sid: string) => {
    const val = Number(scores[sid]);
    if (!subjectId || Number.isNaN(val) || val < 0 || val > 100) {
      Alert.alert('Проверьте балл', 'Введите число от 0 до 100');
      return;
    }
    setBusyId(sid);
    try {
      await apiRequest('/teacher/grades', {
        method: 'POST',
        body: { studentId: sid, subjectId, score: val, week },
      });
      setScores((prev) => ({ ...prev, [sid]: '' }));
      Alert.alert('Сохранено', `Оценка ${val} выставлена (Неделя ${week})`);
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось выставить оценку');
    } finally {
      setBusyId(null);
    }
  };

  const addSubject = async () => {
    if (newSubjName.trim().length < 2) return;
    try {
      const created = await apiRequest<TeacherSubject>('/teacher/subjects', {
        method: 'POST',
        body: { name: newSubjName.trim() },
      });
      setSubjects((prev) => [...prev, created]);
      setSubjectId(created.id);
      setNewSubjName('');
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось создать предмет');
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
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={styles.scroll}>
      <Card style={{ gap: 10 }}>
        <Text style={[styles.lbl, { color: colors.muted }]}>Предмет</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {subjects.map((s) => (
            <TouchableOpacity
              key={s.id}
              onPress={() => setSubjectId(s.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: subjectId === s.id ? colors.accent : colors.card2,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text style={{ color: subjectId === s.id ? '#fff' : colors.text, fontWeight: '700' }}>
                {s.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={[styles.lbl, { color: colors.muted }]}>Группа</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {groups.map((g) => (
            <TouchableOpacity
              key={g.group}
              onPress={() => setGroup(g.group)}
              style={[
                styles.chip,
                {
                  backgroundColor: group === g.group ? colors.accent : colors.card2,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text style={{ color: group === g.group ? '#fff' : colors.text, fontWeight: '700' }}>
                {g.group} ({g.students})
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={[styles.lbl, { color: colors.muted }]}>Неделя (1–15)</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {Array.from({ length: 15 }, (_, i) => i + 1).map((w) => (
            <TouchableOpacity
              key={w}
              onPress={() => setWeek(w)}
              style={[
                styles.wkChip,
                {
                  backgroundColor: week === w ? colors.accent : colors.card2,
                  borderColor: colors.line,
                },
              ]}
            >
              <Text style={{ color: week === w ? '#fff' : colors.text, fontWeight: '800' }}>{w}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Card>

      <SectionLabel title={`Студенты ${group}`} />
      <View style={{ gap: 10 }}>
        {students.map((st) => (
          <Card key={st.id} style={styles.stRow}>
            <Text style={[styles.stName, { color: colors.text }]} numberOfLines={2}>
              {st.fio}
            </Text>
            <TextInput
              value={scores[st.id] || ''}
              onChangeText={(v) => setScores((p) => ({ ...p, [st.id]: v }))}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="0–100"
              placeholderTextColor={colors.muted}
              style={[styles.scoreInp, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
            />
            <TouchableOpacity
              disabled={busyId === st.id}
              onPress={() => submitGrade(st.id)}
              style={[styles.okBtn, { backgroundColor: colors.accent }]}
            >
              <Text style={{ color: '#fff', fontWeight: '800' }}>{busyId === st.id ? '…' : 'ОК'}</Text>
            </TouchableOpacity>
          </Card>
        ))}
      </View>

      <SectionLabel title="Новый предмет" />
      <Card style={{ gap: 10 }}>
        <TextInput
          value={newSubjName}
          onChangeText={setNewSubjName}
          placeholder="Название нового предмета"
          placeholderTextColor={colors.muted}
          style={[styles.inp, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
        />
        <PrimaryButton title="Добавить предмет" icon="plus" onPress={addSubject} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: 16, paddingBottom: 36 },
  lbl: { fontSize: 12, fontWeight: '700' },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, borderWidth: 1, marginRight: 8 },
  wkChip: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  stRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stName: { flex: 1, fontSize: 14, fontWeight: '700' },
  scoreInp: { width: 70, borderWidth: 1, borderRadius: 10, paddingVertical: 8, textAlign: 'center', fontWeight: '700' },
  okBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  inp: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15 },
});
