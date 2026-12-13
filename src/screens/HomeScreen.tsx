import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/i18n';
import { apiRequest } from '../api/client';
import type { LessonItem, StudentDashboardResponse, TeacherSubject } from '../types/api';
import { Badge, Card, ScoreRing, SectionLabel } from '../components/UI';
import { Icon } from '../components/Icon';
import type { HomeStackParamList } from '../navigation/AppNavigator';

type TileDef = {
  id: string;
  label: string;
  icon: string;
  route?: keyof HomeStackParamList;
  url?: string;
  badge?: string;
};

export function HomeScreen() {
  const { colors } = useTheme();
  const { user, unreadCount, remoteConfig, refreshInboxCount, refreshRemoteConfig } = useAuth();
  const { t } = useI18n();
  const nav = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();

  const [refreshing, setRefreshing] = useState(false);
  const [dash, setDash] = useState<StudentDashboardResponse | null>(null);
  const [teacherSubjects, setTeacherSubjects] = useState<TeacherSubject[]>([]);
  const [teacherNext, setTeacherNext] = useState<LessonItem | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      if (user.role === 'student') {
        const d = await apiRequest<StudentDashboardResponse>('/student/dashboard');
        setDash(d);
      } else if (user.role === 'teacher') {
        const [subs, sched] = await Promise.all([
          apiRequest<{ items: TeacherSubject[] }>('/teacher/subjects'),
          apiRequest<{ items: LessonItem[] }>('/schedule'),
        ]);
        setTeacherSubjects(subs.items || []);
        const jsDay = (new Date().getDay() + 6) % 7;
        const sorted = [...(sched.items || [])].sort(
          (a, b) => ((a.day - jsDay + 7) % 7) - ((b.day - jsDay + 7) % 7) || a.start.localeCompare(b.start)
        );
        setTeacherNext(sorted[0] || null);
      }
    } catch {
      // handled gracefully with empty fallback
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadData(), refreshInboxCount(), refreshRemoteConfig()]);
    setRefreshing(false);
  };

  if (!user) return null;

  const firstName = user.firstName || user.fio.split(/\s+/)[1] || user.fio;
  const initials = user.fio
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();

  const studentTiles: TileDef[] = [
    { id: 'rating', label: t('Рейтинг'), icon: 'star', route: 'Rating' },
    { id: 'schedule', label: t('Расписание'), icon: 'calendar', route: 'Schedule' },
    { id: 'grades', label: t('Успеваемость'), icon: 'book', route: 'Grades' },
    { id: 'clubs', label: t('Клубы'), icon: 'ball', route: 'Clubs' },
    { id: 'dorm', label: t('Общежитие'), icon: 'building', route: 'Dorm' },
    { id: 'voting', label: t('Голосование'), icon: 'mic', route: 'Voting' },
  ];

  const teacherTiles: TileDef[] = [
    { id: 'attendance', label: t('Посещаемость'), icon: 'clipboard', route: 'TeacherAttendance' },
    { id: 'tgrades', label: t('Оценки'), icon: 'star', route: 'TeacherGrades' },
    { id: 'schedule', label: t('Расписание'), icon: 'calendar', route: 'Schedule' },
    { id: 'clubs', label: t('Клубы'), icon: 'ball', route: 'Clubs' },
    { id: 'dorm', label: t('Общежитие'), icon: 'building', route: 'Dorm' },
    { id: 'voting', label: t('Голосование'), icon: 'mic', route: 'Voting' },
    { id: 'help', label: t('Помощь'), icon: 'info', route: 'Help' },
  ];

  const baseTiles = user.role === 'teacher' ? teacherTiles : studentTiles;
  const dynamicTiles: TileDef[] = (remoteConfig.extraTiles || [])
    .filter((dt) => !dt.roles || dt.roles.includes(user.role))
    .map((dt) => ({
      id: `dyn-${dt.id}`,
      label: dt.label,
      icon: dt.icon || 'star',
      route: dt.route as keyof HomeStackParamList | undefined,
      url: dt.url,
      badge: dt.badge,
    }));

  const allTiles = [...baseTiles, ...dynamicTiles];

  const openTile = (tile: TileDef) => {
    if (tile.route) {
      nav.navigate(tile.route as any);
    } else if (tile.url) {
      Linking.openURL(tile.url).catch(() => {});
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.page }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
      >
        {/* Greeting Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.hi, { color: colors.muted }]}>{t('Привет,')}</Text>
            <Text style={[styles.name, { color: colors.text }]}>{firstName}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => nav.navigate('Notifications')}
              style={[styles.bellBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <Icon name="bell" size={20} color={colors.text} />
              {unreadCount > 0 ? (
                <View style={[styles.dotBadge, { backgroundColor: colors.danger }]}>
                  <Text style={styles.dotBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
            <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
              <Text style={styles.avatarText}>{initials || 'KU'}</Text>
            </View>
          </View>
        </View>

        {/* University Brand Banner with Bird Mascot */}
        <View style={[styles.brandBanner, { backgroundColor: colors.brand }]}>
          <Image
            source={require('../../assets/bird-idle.png')}
            style={styles.bannerBird}
            resizeMode="contain"
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Kozybayev University</Text>
            <Text style={styles.bannerSub}>
              {user.role === 'teacher'
                ? 'Кабинет преподавателя'
                : `${user.group || 'KU Portal'}${user.login ? ` · ${user.login}` : ''}`}
            </Text>
          </View>
        </View>

        {/* Server-Driven Dynamic Banners from /api/mobile/config */}
        {(remoteConfig.banners || []).map((b) => (
          <Card
            key={b.id}
            onPress={b.url ? () => Linking.openURL(b.url!).catch(() => {}) : undefined}
            style={[styles.dynBanner, { borderLeftWidth: 4, borderLeftColor: colors.accent }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.dynBannerTitle, { color: colors.text }]}>{b.title}</Text>
              {b.subtitle ? (
                <Text style={[styles.dynBannerSub, { color: colors.muted }]}>{b.subtitle}</Text>
              ) : null}
            </View>
            {b.url ? <Icon name="chev" size={16} color={colors.muted} /> : null}
          </Card>
        ))}

        {/* Widgets */}
        <SectionLabel title={t('ВИДЖЕТЫ')} />

        {user.role === 'student' ? (
          <View style={styles.widgets}>
            <Card onPress={() => nav.navigate('Rating')} style={styles.gpaCard}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[styles.fio, { color: colors.text }]} numberOfLines={2}>
                  {user.fio}
                </Text>
                <Text style={[styles.group, { color: colors.muted }]}>{user.group || '—'}</Text>
                <Badge text={t('Общий балл за семестр')} tone="accent" />
              </View>
              <ScoreRing score={dash?.score ?? null} size={84} strokeWidth={7} />
            </Card>

            <Card
              onPress={() => nav.navigate('Schedule')}
              style={[styles.nextCard, { borderLeftWidth: 4, borderLeftColor: colors.accent }]}
            >
              {dash?.next ? (
                <>
                  <Text style={[styles.nextSubj, { color: colors.text }]}>
                    {dash.next.subject} ({dash.next.type})
                  </Text>
                  <Text style={[styles.nextDay, { color: colors.accent }]}>
                    {dash.next.dayName || ''} · {dash.next.start}–{dash.next.end}
                  </Text>
                  {dash.next.room ? (
                    <Text style={[styles.nextMeta, { color: colors.muted }]}>
                      Аудитория: {dash.next.room}
                    </Text>
                  ) : null}
                  {dash.next.teacher ? (
                    <Text style={[styles.nextMeta, { color: colors.muted }]}>
                      Преподаватель: {dash.next.teacher}
                    </Text>
                  ) : null}
                </>
              ) : (
                <Text style={[styles.nextMeta, { color: colors.muted }]}>
                  Занятий в расписании пока нет
                </Text>
              )}
              <View style={styles.nextFoot}>
                <Icon name="info" size={14} color={colors.muted} />
                <Text style={[styles.nextFootText, { color: colors.muted }]}>
                  {t('Следующее занятие в расписании')}
                </Text>
              </View>
            </Card>
          </View>
        ) : (
          <View style={styles.widgets}>
            <Card
              onPress={() => nav.navigate('TeacherAttendance')}
              style={[styles.nextCard, { borderLeftWidth: 4, borderLeftColor: colors.accent }]}
            >
              <View style={styles.teacherTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fio, { color: colors.text }]}>{user.fio}</Text>
                  <Text style={[styles.nextMeta, { color: colors.muted, marginTop: 2 }]}>
                    Предметов: {teacherSubjects.length} · Нажмите для отметки посещаемости
                  </Text>
                </View>
                <View style={[styles.tileIconBox, { backgroundColor: colors.accentDim }]}>
                  <Icon name="clipboard" size={22} color={colors.accent} />
                </View>
              </View>
              {teacherNext ? (
                <View style={[styles.teacherNextBox, { backgroundColor: colors.card2 }]}>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>
                    {teacherNext.subject} ({teacherNext.type}) · {teacherNext.group}
                  </Text>
                  <Text style={{ color: colors.accent, fontSize: 13, fontWeight: '600', marginTop: 2 }}>
                    {teacherNext.dayName} · {teacherNext.start}–{teacherNext.end}
                    {teacherNext.room ? ` · ${teacherNext.room}` : ''}
                  </Text>
                </View>
              ) : null}
            </Card>
          </View>
        )}

        {/* Services Grid */}
        <SectionLabel title={t('СЕРВИСЫ')} />
        <View style={styles.grid}>
          {allTiles.map((tile) => (
            <TouchableOpacity
              key={tile.id}
              activeOpacity={0.78}
              onPress={() => openTile(tile)}
              style={[
                styles.tile,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.line,
                },
              ]}
            >
              <View style={[styles.tileIconBox, { backgroundColor: colors.accentDim }]}>
                <Icon name={tile.icon} size={24} color={colors.accent} />
              </View>
              <Text style={[styles.tileLabel, { color: colors.text }]} numberOfLines={2}>
                {tile.label}
              </Text>
              {tile.badge ? <Badge text={tile.badge} tone="ok" /> : null}
            </TouchableOpacity>
          ))}
        </View>

        {/* Official Website Banner */}
        <Card
          onPress={() => Linking.openURL('https://ku.edu.kz').catch(() => {})}
          style={styles.siteCard}
        >
          <View style={[styles.tileIconBox, { backgroundColor: colors.accentDim }]}>
            <Icon name="tg" size={22} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.siteTitle, { color: colors.text }]}>Сайт Kozybayev University</Text>
            <Text style={[styles.siteSub, { color: colors.muted }]}>Новости, объявления и контакты</Text>
          </View>
          <Icon name="chev" size={16} color={colors.muted} />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  hi: { fontSize: 13, fontWeight: '600' },
  name: { fontSize: 26, fontWeight: '800' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  dotBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  avatar: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  brandBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  bannerBird: { width: 46, height: 46 },
  bannerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  bannerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '500', marginTop: 2 },
  dynBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  dynBannerTitle: { fontSize: 15, fontWeight: '700' },
  dynBannerSub: { fontSize: 13, marginTop: 2 },
  widgets: { gap: 12 },
  gpaCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fio: { fontSize: 16, fontWeight: '800' },
  group: { fontSize: 13, fontWeight: '600' },
  nextCard: { gap: 4 },
  nextSubj: { fontSize: 16, fontWeight: '800' },
  nextDay: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  nextMeta: { fontSize: 13, lineHeight: 19 },
  nextFoot: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  nextFootText: { fontSize: 12 },
  teacherTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  teacherNextBox: { borderRadius: 12, padding: 12, marginTop: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '48.2%',
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 10,
  },
  tileIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  siteCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  siteTitle: { fontSize: 15, fontWeight: '700' },
  siteSub: { fontSize: 12, marginTop: 2 },
});
