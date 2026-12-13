import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { useTheme } from '../theme/theme';
import { useI18n } from '../i18n/i18n';
import { apiRequest, getApiBase } from '../api/client';
import { Badge, Card, EmptyState, PrimaryButton, SectionLabel } from '../components/UI';
import { Icon } from '../components/Icon';

export function MessageScreen() {
  const { colors } = useTheme();
  const { lang } = useI18n();
  const [overview, setOverview] = useState<{
    unread?: number;
    channels?: number;
    activeConfs?: Array<{ id: string; title: string; mode?: string; participants?: number }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<any>('/message/overview');
      setOverview(res);
    } catch {
      setOverview({});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openKuMessage = async (targetPath = '') => {
    setOpening(true);
    try {
      const { code } = await apiRequest<{ code: string }>('/message/handoff', {
        method: 'POST',
        body: {},
      });
      const base = getApiBase();
      const params = new URLSearchParams({ code, lang, dark: colors.dark ? '1' : '0' });
      if (targetPath) params.set('go', targetPath);
      const url = `${base}/ku-message/#${params.toString()}`;
      await WebBrowser.openBrowserAsync(url, { toolbarColor: colors.brand });
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось открыть KU Message');
    } finally {
      setOpening(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.page }} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}
      >
        <Text style={[styles.h1, { color: colors.text }]}>KU Message</Text>

        <Card style={{ gap: 12 }}>
          <View style={styles.row}>
            <View style={[styles.icBox, { backgroundColor: colors.accentDim }]}>
              <Icon name="kumsg" size={26} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.text }]}>Чаты, каналы и видеоконференции</Text>
              <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>
                Мгновенный вход по одноразовому SSO-коду без повторного ввода пароля.
              </Text>
            </View>
          </View>

          {overview?.unread ? (
            <Badge text={`Непрочитанных сообщений: ${overview.unread}`} tone="danger" />
          ) : null}

          <PrimaryButton
            title="Открыть KU Message"
            icon="kumsg"
            loading={opening}
            onPress={() => openKuMessage()}
          />
          <PrimaryButton
            title="Конференции и звонки"
            icon="video"
            tone="ghost"
            loading={opening}
            onPress={() => openKuMessage('/conf')}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

export function ExamScreen() {
  const { colors } = useTheme();
  const [rooms, setRooms] = useState<Array<{ id: string; title: string; state?: string; end?: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<{ rooms: any[] }>('/exams/open');
      setRooms(res.rooms || []);
    } catch {
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openExam = async () => {
    setOpening(true);
    try {
      const { code } = await apiRequest<{ code: string }>('/exam/handoff', {
        method: 'POST',
        body: {},
      });
      const url = `${getApiBase()}/exam-sync/#code=${encodeURIComponent(code)}`;
      await WebBrowser.openBrowserAsync(url, { toolbarColor: colors.brand });
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось открыть Онлайн-экзамен');
    } finally {
      setOpening(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.page }} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />}
      >
        <Text style={[styles.h1, { color: colors.text }]}>Онлайн-экзамен</Text>

        <Card style={{ gap: 12 }}>
          <View style={styles.row}>
            <View style={[styles.icBox, { backgroundColor: colors.accentDim }]}>
              <Icon name="clipboard" size={26} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.text }]}>Тесты, Writing и Speaking</Text>
              <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>
                Безопасный вход по одноразовому коду портала.
              </Text>
            </View>
          </View>
          <PrimaryButton title="Перейти к экзамену" icon="clipboard" loading={opening} onPress={openExam} />
        </Card>

        <SectionLabel title="Открытые экзамены" />
        {loading ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: 20 }} />
        ) : rooms.length === 0 ? (
          <EmptyState icon="clipboard" title="Сейчас открытых экзаменов нет" />
        ) : (
          <View style={{ gap: 10 }}>
            {rooms.map((r) => (
              <Card key={r.id} onPress={openExam} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>{r.title}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Открыт для прохождения</Text>
                </View>
                <Badge text="Открыт" tone="ok" />
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32 },
  h1: { fontSize: 26, fontWeight: '800', marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icBox: { width: 52, height: 52, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800' },
});
