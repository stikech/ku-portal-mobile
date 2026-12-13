import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PALETTES, type PaletteKey, type ThemeMode, useTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { type Lang, useI18n } from '../i18n/i18n';
import { apiRequest, PRESET_SERVERS } from '../api/client';
import { checkAndApplyOtaUpdate, getInitialOtaStatus } from '../services/ota';
import type { SessionItem } from '../types/api';
import { Badge, Card, PrimaryButton, SectionLabel } from '../components/UI';
import { Icon } from '../components/Icon';

export function ProfileScreen() {
  const { colors, mode, palette, setMode, setPalette } = useTheme();
  const { user, apiBase, logout, changeApiBase, refreshRemoteConfig } = useAuth();
  const { lang, setLang, t } = useI18n();

  const [showInRating, setShowInRating] = useState(true);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [otaInfo] = useState(getInitialOtaStatus);
  const [checkingOta, setCheckingOta] = useState(false);
  const [otaNote, setOtaNote] = useState<string | null>(null);

  // Password modal
  const [passModal, setPassModal] = useState(false);
  const [curPass, setCurPass] = useState('');
  const [nextPass, setNextPass] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  // Server modal
  const [serverModal, setServerModal] = useState(false);
  const [customUrl, setCustomUrl] = useState(apiBase);

  const loadSettings = useCallback(async () => {
    try {
      const [st, sess] = await Promise.all([
        apiRequest<{ settings?: { showInRating?: boolean } }>('/settings'),
        apiRequest<{ items?: SessionItem[] }>('/sessions'),
      ]);
      if (st?.settings && typeof st.settings.showInRating === 'boolean') {
        setShowInRating(st.settings.showInRating);
      }
      setSessions(sess?.items || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const toggleRatingPrivacy = async (val: boolean) => {
    setShowInRating(val);
    try {
      await apiRequest('/settings', { method: 'POST', body: { showInRating: val } });
    } catch {
      setShowInRating(!val);
    }
  };

  const handleCheckOta = async () => {
    setCheckingOta(true);
    setOtaNote(null);
    await refreshRemoteConfig();
    const res = await checkAndApplyOtaUpdate({ autoReload: true });
    setCheckingOta(false);
    if (res.reason === 'up-to-date') {
      setOtaNote('Установлена последняя версия приложения.');
    } else if (res.reason === 'unsupported') {
      setOtaNote('В режиме разработки (Expo Go / Dev) OTA отключён. В собранном APK/IPA обновления загружаются автоматически.');
    } else if (res.reason === 'error') {
      setOtaNote(`Ошибка проверки: ${res.error}`);
    }
  };

  const handleChangePassword = async () => {
    if (!curPass || nextPass.length < 8) {
      Alert.alert('Ошибка', 'Новый пароль должен содержать минимум 8 символов');
      return;
    }
    setSavingPass(true);
    try {
      await apiRequest('/auth/password', { method: 'POST', body: { current: curPass, next: nextPass } });
      setPassModal(false);
      setCurPass('');
      setNextPass('');
      Alert.alert('Готово', 'Пароль успешно изменён');
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось сменить пароль');
    } finally {
      setSavingPass(false);
    }
  };

  const revokeOtherSessions = async () => {
    try {
      const r = await apiRequest<{ revoked: number }>('/sessions/revoke', { method: 'POST', body: { all: true } });
      Alert.alert('Сеансы завершены', `Завершено других сеансов: ${r.revoked ?? 0}`);
      loadSettings();
    } catch (e: any) {
      Alert.alert('Ошибка', e?.message || 'Не удалось завершить сеансы');
    }
  };

  if (!user) return null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.page }} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.h1, { color: colors.text }]}>{t('Кабинет')}</Text>

        {/* User Card */}
        <Card style={{ gap: 6 }}>
          <Text style={[styles.name, { color: colors.text }]}>{user.fio}</Text>
          <Text style={{ color: colors.muted, fontSize: 13 }}>
            {user.login ? `${user.login} · ` : ''}
            {user.email}
          </Text>
          <View style={styles.rowGap}>
            <Badge
              text={user.role === 'teacher' ? 'Преподаватель' : user.role === 'staff' ? 'Сотрудник' : 'Студент'}
              tone="accent"
            />
            {user.group ? <Badge text={user.group} tone="neutral" /> : null}
          </View>
        </Card>

        {/* OTA Auto-Updates Card */}
        <SectionLabel title="Автообновления (OTA)" />
        <Card style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 15 }}>
              Обновления без переустановки
            </Text>
            <Badge text={`v${otaInfo.runtimeVersion}`} tone="ok" />
          </View>
          <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>
            Новые кнопки, экраны и исправления из репозитория скачиваются и применяются автоматически при запуске приложения.
          </Text>
          {otaInfo.updateId ? (
            <Text style={{ color: colors.muted, fontSize: 11 }}>
              OTA ID: {otaInfo.updateId.slice(0, 12)}… · Канал: {otaInfo.channel}
            </Text>
          ) : null}
          {otaNote ? <Text style={{ color: colors.accent, fontSize: 13, fontWeight: '600' }}>{otaNote}</Text> : null}
          <PrimaryButton
            title={t('Проверить обновления')}
            icon="download"
            loading={checkingOta}
            onPress={handleCheckOta}
          />
        </Card>

        {/* Appearance */}
        <SectionLabel title={t('Оформление')} />
        <Card style={{ gap: 12 }}>
          <View style={[styles.seg, { backgroundColor: colors.card2 }]}>
            {(
              [
                ['light', 'Светлая'],
                ['dark', 'Тёмная'],
                ['system', 'Как в системе'],
              ] as [ThemeMode, string][]
            ).map(([k, lbl]) => (
              <TouchableOpacity
                key={k}
                onPress={() => setMode(k)}
                style={[styles.segBtn, mode === k && { backgroundColor: colors.card }]}
              >
                <Text style={{ color: mode === k ? colors.text : colors.muted, fontWeight: '700', fontSize: 12 }}>
                  {lbl}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.paletteRow}>
            {(Object.keys(PALETTES) as PaletteKey[]).map((pk) => {
              const p = PALETTES[pk];
              const on = palette === pk;
              return (
                <TouchableOpacity
                  key={pk}
                  onPress={() => setPalette(pk)}
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: p.accent,
                      borderWidth: on ? 3 : 0,
                      borderColor: colors.text,
                    },
                  ]}
                />
              );
            })}
          </View>
        </Card>

        {/* Language */}
        <SectionLabel title={t('Язык интерфейса')} />
        <Card>
          <View style={[styles.seg, { backgroundColor: colors.card2 }]}>
            {(
              [
                ['ru', 'Русский'],
                ['kk', 'Қазақша'],
                ['en', 'English'],
              ] as [Lang, string][]
            ).map(([k, lbl]) => (
              <TouchableOpacity
                key={k}
                onPress={() => setLang(k)}
                style={[styles.segBtn, lang === k && { backgroundColor: colors.card }]}
              >
                <Text style={{ color: lang === k ? colors.text : colors.muted, fontWeight: '700', fontSize: 13 }}>
                  {lbl}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        {/* Privacy & Security */}
        <SectionLabel title={t('Безопасность')} />
        <Card style={{ gap: 14 }}>
          {user.role === 'student' ? (
            <View style={styles.rowBetween}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>Показывать меня в рейтинге</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>Видимость в общем списке группы</Text>
              </View>
              <Switch value={showInRating} onValueChange={toggleRatingPrivacy} />
            </View>
          ) : null}

          <TouchableOpacity onPress={() => setPassModal(true)} style={styles.linkRow}>
            <Icon name="lock" size={18} color={colors.accent} />
            <Text style={[styles.linkText, { color: colors.text }]}>Сменить пароль</Text>
            <Icon name="chev" size={16} color={colors.muted} />
          </TouchableOpacity>

          <TouchableOpacity onPress={revokeOtherSessions} style={styles.linkRow}>
            <Icon name="device" size={18} color={colors.accent} />
            <Text style={[styles.linkText, { color: colors.text }]}>
              Завершить другие сеансы ({sessions.length})
            </Text>
            <Icon name="chev" size={16} color={colors.muted} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setCustomUrl(apiBase);
              setServerModal(true);
            }}
            style={styles.linkRow}
          >
            <Icon name="globe" size={18} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{t('Сервер API')}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }} numberOfLines={1}>
                {apiBase}
              </Text>
            </View>
            <Icon name="chev" size={16} color={colors.muted} />
          </TouchableOpacity>
        </Card>

        <PrimaryButton
          title={t('Выйти')}
          tone="danger"
          icon="door"
          onPress={logout}
          style={{ marginTop: 18 }}
        />
      </ScrollView>

      {/* Change Password Modal */}
      <Modal visible={passModal} transparent animationType="slide" onRequestClose={() => setPassModal(false)}>
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Смена пароля</Text>
              <TouchableOpacity onPress={() => setPassModal(false)}>
                <Icon name="x" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <TextInput
              value={curPass}
              onChangeText={setCurPass}
              secureTextEntry
              placeholder="Текущий пароль"
              placeholderTextColor={colors.muted}
              style={[styles.inp, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
            />
            <TextInput
              value={nextPass}
              onChangeText={setNextPass}
              secureTextEntry
              placeholder="Новый пароль (от 8 символов)"
              placeholderTextColor={colors.muted}
              style={[styles.inp, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
            />
            <PrimaryButton title="Сохранить" onPress={handleChangePassword} loading={savingPass} />
          </View>
        </View>
      </Modal>

      {/* Server Switch Modal */}
      <Modal visible={serverModal} transparent animationType="slide" onRequestClose={() => setServerModal(false)}>
        <View style={styles.backdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.card }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Сервер API</Text>
              <TouchableOpacity onPress={() => setServerModal(false)}>
                <Icon name="x" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>
            {PRESET_SERVERS.map((s) => (
              <TouchableOpacity
                key={s.url}
                onPress={async () => {
                  await changeApiBase(s.url);
                  setServerModal(false);
                }}
                style={[styles.pickRow, { borderBottomColor: colors.line }]}
              >
                <View>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>{s.label}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{s.url}</Text>
                </View>
                {apiBase === s.url ? <Icon name="check" size={18} color={colors.accent} /> : null}
              </TouchableOpacity>
            ))}
            <TextInput
              value={customUrl}
              onChangeText={setCustomUrl}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="https://ku-portal.alwaysdata.net"
              placeholderTextColor={colors.muted}
              style={[styles.inp, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
            />
            <PrimaryButton
              title="Применить"
              onPress={async () => {
                await changeApiBase(customUrl);
                setServerModal(false);
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 36 },
  h1: { fontSize: 26, fontWeight: '800', marginBottom: 14 },
  name: { fontSize: 18, fontWeight: '800' },
  rowGap: { flexDirection: 'row', gap: 8, marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  seg: { flexDirection: 'row', padding: 4, borderRadius: 12 },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  paletteRow: { flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  swatch: { width: 38, height: 38, borderRadius: 19 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  linkText: { flex: 1, fontSize: 14, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 10 },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 4 },
  inp: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15 },
  pickRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
