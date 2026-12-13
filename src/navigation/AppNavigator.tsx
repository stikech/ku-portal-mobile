import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/i18n';
import { Icon } from '../components/Icon';

import { LoginScreen } from '../screens/LoginScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { RatingScreen } from '../screens/RatingScreen';
import { ScheduleScreen } from '../screens/ScheduleScreen';
import { GradesScreen } from '../screens/GradesScreen';
import { TeacherAttendanceScreen } from '../screens/TeacherAttendanceScreen';
import { TeacherGradesScreen } from '../screens/TeacherGradesScreen';
import { ClubsScreen } from '../screens/ClubsScreen';
import { DormScreen } from '../screens/DormScreen';
import { VotingScreen } from '../screens/VotingScreen';
import { HelpScreen } from '../screens/HelpScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { ExamScreen, MessageScreen } from '../screens/ExternalAppsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';

export type HomeStackParamList = {
  HomeMain: undefined;
  Rating: undefined;
  Schedule: undefined;
  Grades: undefined;
  TeacherAttendance: undefined;
  TeacherGrades: undefined;
  Clubs: undefined;
  Dorm: undefined;
  Voting: undefined;
  Help: undefined;
  Notifications: undefined;
};

const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const Tab = createBottomTabNavigator();

function HomeStackNavigator() {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <HomeStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.card },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
      }}
    >
      <HomeStack.Screen name="HomeMain" component={HomeScreen} options={{ headerShown: false }} />
      <HomeStack.Screen name="Rating" component={RatingScreen} options={{ title: t('Рейтинг') }} />
      <HomeStack.Screen name="Schedule" component={ScheduleScreen} options={{ title: t('Расписание') }} />
      <HomeStack.Screen name="Grades" component={GradesScreen} options={{ title: t('Успеваемость') }} />
      <HomeStack.Screen
        name="TeacherAttendance"
        component={TeacherAttendanceScreen}
        options={{ title: t('Посещаемость') }}
      />
      <HomeStack.Screen name="TeacherGrades" component={TeacherGradesScreen} options={{ title: t('Оценки') }} />
      <HomeStack.Screen name="Clubs" component={ClubsScreen} options={{ title: t('Клубы') }} />
      <HomeStack.Screen name="Dorm" component={DormScreen} options={{ title: t('Общежитие') }} />
      <HomeStack.Screen name="Voting" component={VotingScreen} options={{ title: t('Голосование') }} />
      <HomeStack.Screen name="Help" component={HelpScreen} options={{ title: t('Помощь') }} />
      <HomeStack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ title: t('Уведомления') }}
      />
    </HomeStack.Navigator>
  );
}

export function AppNavigator() {
  const { colors } = useTheme();
  const { ready, user } = useAuth();
  const { t } = useI18n();

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  const navTheme = {
    ...(colors.dark ? DarkTheme : DefaultTheme),
    colors: {
      ...(colors.dark ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.accent,
      background: colors.page,
      card: colors.card,
      text: colors.text,
      border: colors.line,
    },
  };

  if (!user) {
    return (
      <NavigationContainer theme={navTheme}>
        <LoginScreen />
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: {
            backgroundColor: colors.tabBg,
            borderTopColor: colors.line,
            height: 62,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        }}
      >
        <Tab.Screen
          name="HomeTab"
          component={HomeStackNavigator}
          options={{
            tabBarLabel: t('Главная'),
            tabBarIcon: ({ color }) => <Icon name="home" size={22} color={color} />,
          }}
        />
        <Tab.Screen
          name="MessageTab"
          component={MessageScreen}
          options={{
            tabBarLabel: 'KU Message',
            tabBarIcon: ({ color }) => <Icon name="kumsg" size={22} color={color} />,
          }}
        />
        <Tab.Screen
          name="ExamTab"
          component={ExamScreen}
          options={{
            tabBarLabel: t('Экзамен'),
            tabBarIcon: ({ color }) => <Icon name="clipboard" size={22} color={color} />,
          }}
        />
        <Tab.Screen
          name="ProfileTab"
          component={ProfileScreen}
          options={{
            tabBarLabel: t('Кабинет'),
            tabBarIcon: ({ color }) => <Icon name="user" size={22} color={color} />,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
