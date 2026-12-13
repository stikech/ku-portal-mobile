import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  PanResponder,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../theme/theme';
import { useI18n } from '../i18n/i18n';
import { apiRequest, getApiBase, getToken } from '../api/client';
import type {
  AttendanceContextResponse,
  AttendanceSessionResponse,
  AttendanceSlot,
  AttendanceStudent,
} from '../types/api';
import { Badge, Card, EmptyState, PrimaryButton, ProgressBar } from '../components/UI';
import { Icon } from '../components/Icon';

export function TeacherAttendanceScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();

  const [ctx, setCtx] = useState<AttendanceContextResponse | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<AttendanceSlot | null>(null);
  const [session, setSession] = useState<AttendanceSessionResponse['session'] | null>(null);
  const [students, setStudents] = useState<AttendanceStudent[]>([]);
  const [marks, setMarks] = useState<Record<string, 'present' | 'absent'>>({});
  const [history, setHistory] = useState<string[]>([]);
  const [mode, setMode] = useState<'deck' | 'list'>('deck');
  const [filter, setFilter] = useState<'all' | 'present' | 'absent'>('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const pan = useMemo(() => new Animated.ValueXY(), []);

  const loadSession = useCallback(async (slot: AttendanceSlot, date: string) => {
    const qs = new URLSearchParams({
      date,
      subjectId: slot.subjectId,
      groups: slot.groups.join(','),
      slotKey: slot.slotKey || '',
      type: slot.type || '',
      start: slot.start || '',
      end: slot.end || '',
      room: slot.room || '',
    });
    const res = await apiRequest<AttendanceSessionResponse>(`/teacher/attendance/session?${qs.toString()}`);
    setSession(res.session);
    setStudents(res.students || []);
    const initial: Record<string, 'present' | 'absent'> = {};
    for (const st of res.students || []) {
      if (st.status === 'present' || st.status === 'absent') initial[st.id] = st.status;
    }
    setMarks(initial);
    setHistory([]);
    const hasUnmarked = (res.students || []).some((st) => !initial[st.id]);
    setMode(hasUnmarked ? 'deck' : 'list');
  }, []);

  const loadContext = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AttendanceContextResponse>('/teacher/attendance/context');
      setCtx(res);
      const pick = res.suggested || res.slots[0] || null;
      setSelectedSlot(pick);
      if (pick) {
        await loadSession(pick, res.date);
      }
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось загрузить расписание');
    } finally {
      setLoading(false);
    }
  }, [loadSession]);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const persistMarks = useCallback(
    async (nextMarks: Record<string, 'present' | 'absent'>) => {
      if (!session || !selectedSlot) return;
      setSaving(true);
      try {
        await apiRequest('/teacher/attendance/save', {
          method: 'POST',
          body: {
            date: session.date,
            subjectId: session.subjectId,
            type: session.type,
            start: session.start,
            end: session.end,
            room: session.room,
            slotKey: session.slotKey,
            groups: session.groups,
            marks: nextMarks,
          },
        });
      } catch (e: any) {
        Alert.alert('Ошибка сохранения', e?.message || 'Не удалось сохранить отметку');
      } finally {
        setSaving(false);
      }
    },
    [session, selectedSlot]
  );

  const unmarkedStudents = useMemo(
    () => students.filter((st) => !marks[st.id]),
    [students, marks]
  );
  const currentCard = unmarkedStudents[0] || null;

  const markStudent = useCallback(
    async (studentId: string, status: 'present' | 'absent', pushHistory = true) => {
      Haptics.impactAsync(
        status === 'present' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium
      ).catch(() => {});
      const next = { ...marks, [studentId]: status };
      setMarks(next);
      if (pushHistory) setHistory((h) => [...h, studentId]);
      const remaining = students.filter((st) => !next[st.id]).length;
      if (remaining === 0 && mode === 'deck') {
        setMode('list');
      }
      await persistMarks(next);
    },
    [marks, mode, persistMarks, students]
  );

  const undoLast = async () => {
    const lastId = history[history.length - 1];
    if (!lastId) return;
    const next = { ...marks };
    delete next[lastId];
    setMarks(next);
    setHistory((h) => h.slice(0, -1));
    setMode('deck');
    await persistMarks(next);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12,
        onPanResponderMove: Animated.event([null, { dx: pan.x }], { useNativeDriver: false }),
        onPanResponderRelease: (_, g) => {
          if (currentCard && g.dx > 85) {
            Animated.timing(pan, { toValue: { x: 400, y: 0 }, duration: 150, useNativeDriver: false }).start(() => {
              pan.setValue({ x: 0, y: 0 });
              markStudent(currentCard.id, 'present');
            });
          } else if (currentCard && g.dx < -85) {
            Animated.timing(pan, { toValue: { x: -400, y: 0 }, duration: 150, useNativeDriver: false }).start(() => {
              pan.setValue({ x: 0, y: 0 });
              markStudent(currentCard.id, 'absent');
            });
          } else {
            Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
          }
        },
      }),
    [currentCard, markStudent, pan]
  );

  const handleExportXlsx = async () => {
    if (!session) return;
    const tok = getToken();
    if (!tok) return;
    setExporting(true);
    try {
      const qs = new URLSearchParams({
        date: session.date,
        subjectId: session.subjectId,
        groups: session.groups.join(','),
        slotKey: session.slotKey || '',
        type: session.type || '',
        start: session.start || '',
        end: session.end || '',
        room: session.room || '',
      });
      const url = `${getApiBase()}/api/teacher/attendance/export?${qs.toString()}`;
      const localPath = `${FileSystem.cacheDirectory}attendance-${session.date}.xlsx`;
      const dl = await FileSystem.downloadAsync(url, localPath, {
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (dl.status !== 200) throw new Error(`HTTP ${dl.status}`);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(dl.uri, {
          mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          dialogTitle: 'Экспорт ведомости посещаемости',
        });
      } else {
        Alert.alert('Готово', `Файл сохранён: ${dl.uri}`);
      }
    } catch (e: any) {
      Alert.alert('Ошибка экспорта', e?.message || 'Не удалось скачать Excel');
    } finally {
      setExporting(false);
    }
  };

  const presentCount = Object.values(marks).filter((v) => v === 'present').length;
  const absentCount = Object.values(marks).filter((v) => v === 'absent').length;
  const markedCount = presentCount + absentCount;
  const pct = students.length ? Math.round((markedCount / students.length) * 100) : 0;

  const filteredList = students.filter((st) => {
    const status = marks[st.id] || null;
    if (filter === 'present') return status === 'present';
    if (filter === 'absent') return status === 'absent';
    return true;
  });

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.page }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!ctx || !selectedSlot) {
    return (
      <View style={[styles.pad, { flex: 1, backgroundColor: colors.page }]}>
        <EmptyState
          icon="clipboard"
          title="Нет доступных занятий"
          subtitle="Добавьте пару в расписании, чтобы отмечать посещаемость."
        />
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={styles.scroll}>
      {/* Slot Selector Strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {ctx.slots.map((sl) => {
          const active = sl.slotKey === selectedSlot.slotKey;
          return (
            <TouchableOpacity
              key={sl.slotKey || `${sl.subjectId}-${sl.groups.join('-')}`}
              onPress={async () => {
                setSelectedSlot(sl);
                await loadSession(sl, ctx.date);
              }}
              style={[
                styles.slotPill,
                {
                  backgroundColor: active ? colors.accent : colors.card,
                  borderColor: active ? colors.accent : colors.line,
                },
              ]}
            >
              <Text style={{ color: active ? '#fff' : colors.text, fontWeight: '700', fontSize: 13 }}>
                {sl.subject} ({sl.groups.join(', ')})
              </Text>
              <Text style={{ color: active ? 'rgba(255,255,255,0.85)' : colors.muted, fontSize: 11 }}>
                {sl.dayName} {sl.start}–{sl.end}
                {sl.matchKind === 'live' ? ' · Сейчас' : ''}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Progress & Mode Switch */}
      <Card style={{ gap: 10, marginBottom: 14 }}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {selectedSlot.subject} {selectedSlot.type ? `(${selectedSlot.type})` : ''}
            </Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
              {session?.date} · Группы: {selectedSlot.groups.join(', ')}
            </Text>
          </View>
          {saving ? <ActivityIndicator size="small" color={colors.accent} /> : null}
        </View>

        <ProgressBar value={pct} color={colors.accent} height={7} />

        <View style={styles.statsRow}>
          <Badge text={`Есть: ${presentCount}`} tone="ok" />
          <Badge text={`Нет: ${absentCount}`} tone="danger" />
          <Badge text={`Осталось: ${students.length - markedCount}`} tone="neutral" />
        </View>

        <View style={[styles.modeTabs, { backgroundColor: colors.card2 }]}>
          <TouchableOpacity
            onPress={() => setMode('deck')}
            style={[styles.modeBtn, mode === 'deck' && { backgroundColor: colors.card }]}
          >
            <Text style={{ fontWeight: '700', color: mode === 'deck' ? colors.text : colors.muted }}>
              Карточки ({unmarkedStudents.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMode('list')}
            style={[styles.modeBtn, mode === 'list' && { backgroundColor: colors.card }]}
          >
            <Text style={{ fontWeight: '700', color: mode === 'list' ? colors.text : colors.muted }}>
              Список ({students.length})
            </Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* Anki Card Mode */}
      {mode === 'deck' ? (
        currentCard ? (
          <View style={{ gap: 14 }}>
            <Animated.View
              {...panResponder.panHandlers}
              style={[
                styles.ankiCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.line,
                  transform: [{ translateX: pan.x }],
                },
              ]}
            >
              <Badge text={currentCard.group} tone="accent" />
              <Text style={[styles.ankiName, { color: colors.text }]}>{currentCard.fio}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>
                Свайп влево — Нет · Свайп вправо — Здесь
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>
                Карточка {markedCount + 1} из {students.length}
              </Text>
            </Animated.View>

            <View style={styles.ankiBtns}>
              <PrimaryButton
                title={t('Нет')}
                icon="x"
                tone="danger"
                onPress={() => markStudent(currentCard.id, 'absent')}
                style={{ flex: 1 }}
              />
              <PrimaryButton
                title={t('Здесь')}
                icon="check"
                tone="ok"
                onPress={() => markStudent(currentCard.id, 'present')}
                style={{ flex: 1 }}
              />
            </View>

            {history.length > 0 ? (
              <PrimaryButton title="Отменить последнюю" icon="undo" tone="ghost" onPress={undoLast} />
            ) : null}
          </View>
        ) : (
          <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 26 }}>
            <Icon name="check" size={36} color={colors.ok} />
            <Text style={[styles.title, { color: colors.text }]}>Все студенты отмечены!</Text>
            <Text style={{ color: colors.muted, fontSize: 13, textAlign: 'center' }}>
              Перейдите в «Список», чтобы отметить опоздавших, или скачайте ведомость в Excel.
            </Text>
            <PrimaryButton title="Открыть список" onPress={() => setMode('list')} />
          </Card>
        )
      ) : (
        /* Summary & Late-Student List Mode */
        <View style={{ gap: 10 }}>
          <View style={styles.filterRow}>
            {(
              [
                ['all', `Все (${students.length})`],
                ['present', `Есть (${presentCount})`],
                ['absent', `Нет (${absentCount})`],
              ] as const
            ).map(([k, lbl]) => (
              <TouchableOpacity
                key={k}
                onPress={() => setFilter(k)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: filter === k ? colors.accent : colors.card,
                    borderColor: filter === k ? colors.accent : colors.line,
                  },
                ]}
              >
                <Text style={{ color: filter === k ? '#fff' : colors.text, fontWeight: '700', fontSize: 12 }}>
                  {lbl}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {filteredList.map((st) => {
            const status = marks[st.id] || null;
            return (
              <Card key={st.id} style={styles.listRow}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={[styles.listName, { color: colors.text }]}>{st.fio}</Text>
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                    <Badge text={st.group} tone="neutral" />
                    {status === 'present' ? (
                      <Badge text="Здесь" tone="ok" />
                    ) : status === 'absent' ? (
                      <Badge text="Нет" tone="danger" />
                    ) : (
                      <Badge text="Не отмечен" tone="warn" />
                    )}
                  </View>
                </View>

                {status === 'present' ? (
                  <TouchableOpacity
                    onPress={() => markStudent(st.id, 'absent', false)}
                    style={[styles.miniBtn, { backgroundColor: colors.dangerDim }]}
                  >
                    <Text style={{ color: colors.danger, fontWeight: '800', fontSize: 12 }}>Нет</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={() => markStudent(st.id, 'present', false)}
                    style={[styles.miniBtn, { backgroundColor: colors.ok }]}
                  >
                    <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>Здесь</Text>
                  </TouchableOpacity>
                )}
              </Card>
            );
          })}

          <PrimaryButton
            title={t('Скачать Excel (.xlsx)')}
            icon="download"
            onPress={handleExportXlsx}
            loading={exporting}
            style={{ marginTop: 8 }}
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pad: { padding: 16 },
  scroll: { padding: 16, paddingBottom: 36 },
  slotPill: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, marginRight: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: '800' },
  statsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  modeTabs: { flexDirection: 'row', padding: 4, borderRadius: 12 },
  modeBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  ankiCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 28,
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  ankiName: { fontSize: 22, fontWeight: '800', textAlign: 'center', lineHeight: 29 },
  ankiBtns: { flexDirection: 'row', gap: 12 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  filterChip: { flex: 1, paddingVertical: 9, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  listRow: { flexDirection: 'row', alignItems: 'center' },
  listName: { fontSize: 15, fontWeight: '700' },
  miniBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
});
