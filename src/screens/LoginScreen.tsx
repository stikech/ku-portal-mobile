import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/i18n';
import { apiRequest, PRESET_SERVERS } from '../api/client';
import { Card, PrimaryButton } from '../components/UI';
import { Icon } from '../components/Icon';

export function LoginScreen() {
  const { colors } = useTheme();
  const { login, apiBase, changeApiBase } = useAuth();
  const { t } = useI18n();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [need2fa, setNeed2fa] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Registration state
  const [regRole, setRegRole] = useState<'student' | 'teacher'>('student');
  const [regFirst, setRegFirst] = useState('');
  const [regLast, setRegLast] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regGroup, setRegGroup] = useState('');
  const [groups, setGroups] = useState<string[]>([]);
  const [groupPickerOpen, setGroupPickerOpen] = useState(false);

  // Server switcher modal
  const [serverModal, setServerModal] = useState(false);
  const [customUrl, setCustomUrl] = useState(apiBase);

  useEffect(() => {
    setCustomUrl(apiBase);
  }, [apiBase]);

  useEffect(() => {
    if (tab !== 'register') return;
    apiRequest<{ groups: string[] }>('/groups', { skipAuth: true })
      .then((d) => setGroups(Array.isArray(d.groups) ? d.groups : []))
      .catch(() => setGroups([]));
  }, [tab, apiBase]);

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      setError('Введите логин (или email) и пароль');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await login(identifier, password, need2fa ? totpCode : undefined);
      if (res.need2fa) {
        setNeed2fa(true);
        setError(null);
      }
    } catch (e: any) {
      setError(e?.message || 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!regFirst.trim() || !regLast.trim() || !regEmail.trim() || regPass.length < 8) {
      setError('Заполните ФИО, email и пароль (минимум 8 символов)');
      return;
    }
    if (regRole === 'student' && !regGroup) {
      setError('Выберите учебную группу');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        skipAuth: true,
        body: {
          role: regRole,
          firstName: regFirst.trim(),
          lastName: regLast.trim(),
          email: regEmail.trim(),
          password: regPass,
          ...(regRole === 'student' ? { group: regGroup } : {}),
        },
      });
      Alert.alert(
        'Заявка отправлена',
        'После подтверждения администратором портала вы сможете войти в приложение.'
      );
      setTab('login');
      setIdentifier(regEmail.trim());
    } catch (e: any) {
      setError(e?.message || 'Не удалось отправить заявку');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.page }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={[styles.logoCircle, { backgroundColor: colors.brand }]}>
              <Image
                source={require('../../assets/bird-idle.png')}
                style={styles.bird}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.brandTitle, { color: colors.text }]}>KU Portal</Text>
            <Text style={[styles.brandSub, { color: colors.muted }]}>
              Kozybayev University · Мобильное приложение
            </Text>
          </View>

          <View style={[styles.tabs, { backgroundColor: colors.card2 }]}>
            <TouchableOpacity
              onPress={() => {
                setTab('login');
                setError(null);
              }}
              style={[styles.tabBtn, tab === 'login' && { backgroundColor: colors.card }]}
            >
              <Text style={[styles.tabText, { color: tab === 'login' ? colors.text : colors.muted }]}>
                {t('Войти')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setTab('register');
                setError(null);
              }}
              style={[styles.tabBtn, tab === 'register' && { backgroundColor: colors.card }]}
            >
              <Text
                style={[styles.tabText, { color: tab === 'register' ? colors.text : colors.muted }]}
              >
                {t('Регистрация')}
              </Text>
            </TouchableOpacity>
          </View>

          <Card style={styles.formCard}>
            {tab === 'login' ? (
              <>
                <Text style={[styles.label, { color: colors.muted }]}>Логин или email</Text>
                <TextInput
                  value={identifier}
                  onChangeText={setIdentifier}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="Например: ISU6656 или TCH2601"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
                />

                <Text style={[styles.label, { color: colors.muted }]}>Пароль</Text>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="••••••••"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
                />

                {need2fa ? (
                  <>
                    <Text style={[styles.label, { color: colors.muted }]}>Код 2FA (6 цифр)</Text>
                    <TextInput
                      value={totpCode}
                      onChangeText={setTotpCode}
                      keyboardType="number-pad"
                      maxLength={6}
                      placeholder="000000"
                      placeholderTextColor={colors.muted}
                      style={[styles.input, { color: colors.text, borderColor: colors.accent, backgroundColor: colors.card2 }]}
                    />
                  </>
                ) : null}

                {error ? <Text style={[styles.err, { color: colors.danger }]}>{error}</Text> : null}

                <PrimaryButton
                  title={need2fa ? 'Подтвердить 2FA' : t('Войти')}
                  onPress={handleLogin}
                  loading={loading}
                  style={{ marginTop: 8 }}
                />
              </>
            ) : (
              <>
                <View style={styles.roleRow}>
                  {(['student', 'teacher'] as const).map((r) => (
                    <TouchableOpacity
                      key={r}
                      onPress={() => setRegRole(r)}
                      style={[
                        styles.roleChip,
                        {
                          borderColor: regRole === r ? colors.accent : colors.line,
                          backgroundColor: regRole === r ? colors.accentDim : colors.card2,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontWeight: '700',
                          color: regRole === r ? colors.accentDeep : colors.text2,
                        }}
                      >
                        {r === 'student' ? 'Студент' : 'Преподаватель'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.label, { color: colors.muted }]}>Фамилия</Text>
                <TextInput
                  value={regLast}
                  onChangeText={setRegLast}
                  placeholder="Ахметов"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
                />

                <Text style={[styles.label, { color: colors.muted }]}>Имя</Text>
                <TextInput
                  value={regFirst}
                  onChangeText={setRegFirst}
                  placeholder="Данияр"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
                />

                {regRole === 'student' ? (
                  <>
                    <Text style={[styles.label, { color: colors.muted }]}>Группа</Text>
                    <TouchableOpacity
                      onPress={() => setGroupPickerOpen(true)}
                      style={[styles.input, styles.pickerBtn, { borderColor: colors.line, backgroundColor: colors.card2 }]}
                    >
                      <Text style={{ color: regGroup ? colors.text : colors.muted }}>
                        {regGroup || 'Выберите группу из списка'}
                      </Text>
                      <Icon name="chev" size={16} color={colors.muted} />
                    </TouchableOpacity>
                  </>
                ) : null}

                <Text style={[styles.label, { color: colors.muted }]}>Email</Text>
                <TextInput
                  value={regEmail}
                  onChangeText={setRegEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="student@ku.edu.kz"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
                />

                <Text style={[styles.label, { color: colors.muted }]}>Пароль (от 8 символов)</Text>
                <TextInput
                  value={regPass}
                  onChangeText={setRegPass}
                  secureTextEntry
                  placeholder="Минимум 8 символов"
                  placeholderTextColor={colors.muted}
                  style={[styles.input, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
                />

                {error ? <Text style={[styles.err, { color: colors.danger }]}>{error}</Text> : null}

                <PrimaryButton
                  title="Отправить заявку"
                  onPress={handleRegister}
                  loading={loading}
                  style={{ marginTop: 8 }}
                />
              </>
            )}
          </Card>

          <TouchableOpacity
            onPress={() => setServerModal(true)}
            style={[styles.serverPill, { borderColor: colors.line, backgroundColor: colors.card }]}
          >
            <Icon name="globe" size={16} color={colors.accent} />
            <Text style={[styles.serverText, { color: colors.muted }]} numberOfLines={1}>
              Сервер: <Text style={{ color: colors.text, fontWeight: '600' }}>{apiBase}</Text>
            </Text>
            <Icon name="chev" size={14} color={colors.muted} />
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Group selector modal */}
      <Modal visible={groupPickerOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
            <View style={styles.modalHead}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Выберите группу</Text>
              <TouchableOpacity onPress={() => setGroupPickerOpen(false)}>
                <Icon name="x" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 360 }}>
              {groups.map((g) => (
                <TouchableOpacity
                  key={g}
                  onPress={() => {
                    setRegGroup(g);
                    setGroupPickerOpen(false);
                  }}
                  style={[styles.pickRow, { borderBottomColor: colors.line }]}
                >
                  <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{g}</Text>
                  {regGroup === g ? <Icon name="check" size={18} color={colors.accent} /> : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Server URL switcher modal */}
      <Modal visible={serverModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: colors.card }]}>
            <View style={styles.modalHead}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Сервер KU Portal</Text>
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
            <Text style={[styles.label, { color: colors.muted, marginTop: 12 }]}>Свой адрес</Text>
            <TextInput
              value={customUrl}
              onChangeText={setCustomUrl}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="https://ku-portal.alwaysdata.net"
              placeholderTextColor={colors.muted}
              style={[styles.input, { color: colors.text, borderColor: colors.line, backgroundColor: colors.card2 }]}
            />
            <PrimaryButton
              title="Сохранить сервер"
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
  safe: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  hero: { alignItems: 'center', marginTop: 12, marginBottom: 20 },
  logoCircle: {
    width: 82,
    height: 82,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  bird: { width: 64, height: 64 },
  brandTitle: { fontSize: 26, fontWeight: '800' },
  brandSub: { fontSize: 13, marginTop: 4 },
  tabs: { flexDirection: 'row', borderRadius: 14, padding: 4, marginBottom: 14 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabText: { fontWeight: '700', fontSize: 14 },
  formCard: { gap: 4 },
  label: { fontSize: 12, fontWeight: '600', marginTop: 10, marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  roleChip: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  err: { fontSize: 13, fontWeight: '600', marginTop: 8 },
  serverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  serverText: { flex: 1, fontSize: 13 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  pickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
