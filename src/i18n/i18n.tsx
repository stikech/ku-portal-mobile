import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Lang = 'ru' | 'kk' | 'en';

const DICT: Record<string, { kk: string; en: string }> = {
  'Главная': { kk: 'Басты бет', en: 'Home' },
  'Экзамен': { kk: 'Емтихан', en: 'Exam' },
  'Кабинет': { kk: 'Кабинет', en: 'Profile' },
  'Рейтинг': { kk: 'Рейтинг', en: 'Rating' },
  'Расписание': { kk: 'Кесте', en: 'Schedule' },
  'Успеваемость': { kk: 'Үлгерім', en: 'Grades' },
  'Клубы': { kk: 'Клубтар', en: 'Clubs' },
  'Общежитие': { kk: 'Жатақхана', en: 'Dormitory' },
  'Голосование': { kk: 'Дауыс беру', en: 'Voting' },
  'Посещаемость': { kk: 'Қатысу', en: 'Attendance' },
  'Оценки': { kk: 'Бағалар', en: 'Grades' },
  'Помощь': { kk: 'Көмек', en: 'Help' },
  'Уведомления': { kk: 'Хабарландырулар', en: 'Notifications' },
  'Привет,': { kk: 'Сәлем,', en: 'Hello,' },
  'Общий балл за семестр': { kk: 'Семестрдегі жалпы балл', en: 'Semester GPA' },
  'Общая оценка': { kk: 'Жалпы баға', en: 'Overall grade' },
  'Следующее занятие в расписании': { kk: 'Кестедегі келесі сабақ', en: 'Next scheduled class' },
  'ВИДЖЕТЫ': { kk: 'ВИДЖЕТТЕР', en: 'WIDGETS' },
  'СЕРВИСЫ': { kk: 'СЕРВИСТЕР', en: 'SERVICES' },
  'Войти': { kk: 'Кіру', en: 'Sign in' },
  'Выйти': { kk: 'Шығу', en: 'Sign out' },
  'Регистрация': { kk: 'Тіркелу', en: 'Register' },
  'Здесь': { kk: 'Осында', en: 'Present' },
  'Нет': { kk: 'Жоқ', en: 'Absent' },
  'Скачать Excel (.xlsx)': { kk: 'Excel (.xlsx) жүктеу', en: 'Download Excel (.xlsx)' },
  'Проверить обновления': { kk: 'Жаңартуларды тексеру', en: 'Check for updates' },
  'Оформление': { kk: 'Безендіру', en: 'Appearance' },
  'Язык интерфейса': { kk: 'Интерфейс тілі', en: 'Language' },
  'Безопасность': { kk: 'Қауіпсіздік', en: 'Security' },
  'Сервер API': { kk: 'API сервері', en: 'API Server' },
  'Загрузка…': { kk: 'Жүктелуде…', en: 'Loading…' },
  'Оценок пока нет': { kk: 'Бағалар әзірше жоқ', en: 'No grades yet' },
  'Неделя': { kk: 'Апта', en: 'Week' },
  'Рейтинг группы': { kk: 'Топ рейтингі', en: 'Group rating' },
};

export const WEEKDAYS_SHORT: Record<Lang, string[]> = {
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  kk: ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жк'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

interface I18nCtxValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (ru: string) => string;
}

const I18nCtx = createContext<I18nCtxValue | null>(null);
const STORE_LANG = 'ku_mobile_lang';

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ru');

  useEffect(() => {
    AsyncStorage.getItem(STORE_LANG).then((v) => {
      if (v === 'ru' || v === 'kk' || v === 'en') setLangState(v);
    }).catch(() => {});
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(STORE_LANG, l).catch(() => {});
  };

  const t = (ru: string) => {
    if (lang === 'ru') return ru;
    const row = DICT[ru];
    return row ? row[lang] : ru;
  };

  return <I18nCtx.Provider value={{ lang, setLang, t }}>{children}</I18nCtx.Provider>;
}

export function useI18n(): I18nCtxValue {
  const ctx = useContext(I18nCtx);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
