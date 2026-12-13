import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme, scoreTone } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/i18n';
import { apiRequest } from '../api/client';
import type { RatingResponse, RatingSubject } from '../types/api';
import { Badge, Card, EmptyState, ProgressBar, ScoreRing } from '../components/UI';
import { Icon } from '../components/Icon';

export function RatingScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { t } = useI18n();

  const [data, setData] = useState<RatingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSubj, setSelectedSubj] = useState<RatingSubject | null>(null);
  const [groupModal, setGroupModal] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<RatingResponse>('/rating');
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

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.page }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!data) {
    return (
      <View style={[styles.pad, { backgroundColor: colors.page, flex: 1 }]}>
        <EmptyState icon="star" title="Не удалось загрузить рейтинг" />
      </View>
    );
  }

  const gradedWeeksCount = (subj: RatingSubject) =>
    subj.weeks.filter((w) => w.score != null).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
      >
        {/* Student Hero Card */}
        <Card style={styles.heroCard}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[styles.heroName, { color: colors.text }]}>{user?.fio || 'Студент'}</Text>
            <Text style={[styles.heroGroup, { color: colors.muted }]}>{data.group}</Text>
            <Badge text={t('Общий балл за семестр')} tone="accent" />
            {data.selfPos != null ? (
              <TouchableOpacity
                onPress={() => setGroupModal(true)}
                style={[styles.groupBtn, { backgroundColor: colors.card2, borderColor: colors.line }]}
              >
                <Icon name="users" size={15} color={colors.accent} />
                <Text style={[styles.groupBtnText, { color: colors.text }]}>
                  {t('Рейтинг группы')}: #{data.selfPos} из {data.total}
                </Text>
                <Icon name="chev" size={14} color={colors.muted} />
              </TouchableOpacity>
            ) : null}
          </View>
          <ScoreRing score={data.selfAvg} size={92} strokeWidth={8} />
        </Card>

        {data.selfHidden ? (
          <Card style={{ marginTop: 10 }}>
            <Text style={{ color: colors.muted, fontSize: 13 }}>
              Вы скрыли себя из общего рейтинга в настройках конфиденциальности.
            </Text>
          </Card>
        ) : null}

        {/* Subject Cards */}
        <View style={styles.list}>
          {data.subjects.length === 0 ? (
            <EmptyState icon="book" title={t('Оценок пока нет')} />
          ) : (
            data.subjects.map((subj) => {
              const tone = scoreTone(subj.score, colors);
              return (
                <Card
                  key={subj.id}
                  onPress={() => setSelectedSubj(subj)}
                  style={styles.subjCard}
                >
                  <View style={styles.subjTop}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={[styles.subjName, { color: colors.text }]} numberOfLines={2}>
                        {subj.name}
                      </Text>
                      <Text style={[styles.subjTeacher, { color: colors.muted }]} numberOfLines={1}>
                        {subj.score == null ? t('Оценок пока нет') : subj.teacher}
                      </Text>
                    </View>
                    <View style={styles.subjRight}>
                      <Text style={[styles.subjScore, { color: tone }]}>
                        {subj.score == null ? '—' : Math.round(subj.score)}
                      </Text>
                      <View style={[styles.chevCircle, { borderColor: colors.line }]}>
                        <Icon name="chev" size={14} color={colors.muted} />
                      </View>
                    </View>
                  </View>
                  <ProgressBar value={subj.score ?? 0} color={tone} height={6} />
                </Card>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* 15-Week Breakdown Modal */}
      <Modal
        visible={!!selectedSubj}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedSubj(null)}
      >
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={styles.grabber} />
            {selectedSubj ? (
              <>
                <View style={styles.sheetHead}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={[styles.sheetTitle, { color: colors.text }]}>
                      {selectedSubj.name}
                    </Text>
                    <Text style={[styles.sheetMeta, { color: colors.muted }]}>
                      Преподаватель: {selectedSubj.teacher}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setSelectedSubj(null)}
                    style={[styles.closeBtn, { backgroundColor: colors.card2 }]}
                  >
                    <Icon name="x" size={18} color={colors.text} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.weekCaption, { color: colors.muted }]}>
                  Рейтинги за неделю (1–15):
                </Text>

                <ScrollView style={styles.weeksScroll} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
                  {selectedSubj.weeks.map((wk) => {
                    const tone = scoreTone(wk.score, colors);
                    return (
                      <View
                        key={wk.week}
                        style={[styles.weekRow, { backgroundColor: colors.card2, borderColor: colors.line }]}
                      >
                        <View style={styles.weekTop}>
                          <Text style={[styles.weekLabel, { color: colors.text }]}>
                            {t('Неделя')} {wk.week}
                          </Text>
                          <Text
                            style={[
                              styles.weekVal,
                              { color: wk.score == null ? colors.danger : tone },
                            ]}
                          >
                            {wk.score == null ? '-' : wk.score}
                          </Text>
                        </View>
                        <ProgressBar value={wk.score ?? 0} color={tone} height={5} />
                      </View>
                    );
                  })}
                </ScrollView>

                {/* Pinned Overall Grade Footer (no trailing '/') */}
                <View
                  style={[
                    styles.totalFooter,
                    { backgroundColor: colors.card2, borderColor: colors.line },
                  ]}
                >
                  <View style={styles.weekTop}>
                    <View>
                      <Text style={[styles.totalTitle, { color: colors.text }]}>
                        {t('Общая оценка')}
                      </Text>
                      <Text style={[styles.totalSub, { color: colors.muted }]}>
                        Оценено недель: {gradedWeeksCount(selectedSubj)} из 15
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.totalScore,
                        { color: scoreTone(selectedSubj.score, colors) },
                      ]}
                    >
                      {selectedSubj.score == null ? '—' : Math.round(selectedSubj.score)}
                    </Text>
                  </View>
                  <ProgressBar
                    value={selectedSubj.score ?? 0}
                    color={scoreTone(selectedSubj.score, colors)}
                    height={7}
                  />
                </View>
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Group Rating Leaderboard Modal */}
      <Modal
        visible={groupModal}
        transparent
        animationType="slide"
        onRequestClose={() => setGroupModal(false)}
      >
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={styles.grabber} />
            <View style={styles.sheetHead}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>
                {t('Рейтинг группы')} · {data.group}
              </Text>
              <TouchableOpacity
                onPress={() => setGroupModal(false)}
                style={[styles.closeBtn, { backgroundColor: colors.card2 }]}
              >
                <Icon name="x" size={18} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 420 }}>
              {data.rows.map((r) => {
                const isMe = r.id === user?.id;
                return (
                  <View
                    key={r.id}
                    style={[
                      styles.leaderRow,
                      {
                        borderBottomColor: colors.line,
                        backgroundColor: isMe ? colors.accentDim : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.leaderPos, { color: colors.muted }]}>#{r.pos}</Text>
                    <Text style={[styles.leaderName, { color: colors.text }]} numberOfLines={1}>
                      {r.fio}
                    </Text>
                    <Text style={[styles.leaderAvg, { color: scoreTone(r.avg, colors) }]}>
                      {r.avg == null ? '—' : r.avg.toFixed(1)}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pad: { padding: 16 },
  scroll: { padding: 16, paddingBottom: 32 },
  heroCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroName: { fontSize: 18, fontWeight: '800' },
  heroGroup: { fontSize: 13, fontWeight: '600' },
  groupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  groupBtnText: { fontSize: 12, fontWeight: '700' },
  list: { gap: 12, marginTop: 14 },
  subjCard: { gap: 12 },
  subjTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subjName: { fontSize: 16, fontWeight: '700' },
  subjTeacher: { fontSize: 12, marginTop: 3 },
  subjRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  subjScore: { fontSize: 22, fontWeight: '800' },
  chevCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.52)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 18,
    paddingBottom: 26,
    maxHeight: '86%',
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#94a3b8',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 },
  sheetTitle: { fontSize: 19, fontWeight: '800' },
  sheetMeta: { fontSize: 13, marginTop: 4 },
  closeBtn: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  weekCaption: { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  weeksScroll: { maxHeight: 340 },
  weekRow: { borderRadius: 14, padding: 12, borderWidth: 1, gap: 8 },
  weekTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  weekLabel: { fontSize: 14, fontWeight: '600' },
  weekVal: { fontSize: 17, fontWeight: '800' },
  totalFooter: { borderRadius: 16, padding: 14, borderWidth: 1, marginTop: 12, gap: 10 },
  totalTitle: { fontSize: 16, fontWeight: '800' },
  totalSub: { fontSize: 12, marginTop: 2 },
  totalScore: { fontSize: 26, fontWeight: '800' },
  leaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  leaderPos: { width: 32, fontWeight: '800', fontSize: 14 },
  leaderName: { flex: 1, fontWeight: '600', fontSize: 14 },
  leaderAvg: { fontWeight: '800', fontSize: 16 },
});
