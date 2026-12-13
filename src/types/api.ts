export type UserRole = 'student' | 'teacher' | 'staff';

export interface UserPerms {
  admin?: boolean;
  clubs?: string[];
  dorm?: boolean;
  results?: boolean;
  groupAdminGroups?: string[];
}

export interface PortalUser {
  id: string;
  role: UserRole;
  fio: string;
  firstName?: string;
  email: string;
  login?: string;
  group?: string;
  program?: 'ku' | 'arizona' | string;
  dept?: string;
  perms?: UserPerms;
  demo?: boolean;
  mustChangePassword?: boolean;
  mustSetup2fa?: boolean;
}

export interface LoginResponse {
  token?: string;
  user?: PortalUser;
  need2fa?: boolean;
  error?: string;
}

export interface LessonItem {
  id: string;
  day: number;
  dayName?: string;
  type: string;
  start: string;
  end: string;
  room?: string;
  subject: string;
  teacher?: string;
  group?: string;
}

export interface StudentDashboardResponse {
  score: number | null;
  group: string;
  next: (LessonItem & { today?: boolean; inDays?: number }) | null;
}

export interface GradeItem {
  id: string;
  subject: string;
  teacher: string;
  score: number;
  date: string;
  week?: number;
}

export interface RatingWeek {
  week: number;
  score: number | null;
  date: string | null;
  count: number;
}

export interface RatingSubject {
  id: string;
  name: string;
  teacher: string;
  score: number | null;
  count: number;
  grades: Array<{ id: string; score: number; teacher: string; date: string; week: number }>;
  weeks: RatingWeek[];
}

export interface RatingRow {
  id: string;
  fio: string;
  online: boolean;
  avg: number | null;
  pos: number;
}

export interface RatingResponse {
  group: string;
  selfPos: number | null;
  selfAvg: number | null;
  total: number;
  selfHidden: boolean;
  rows: RatingRow[];
  subjects: RatingSubject[];
}

export interface TeacherSubject {
  id: string;
  name: string;
  discipline?: string;
}

export interface TeacherGroup {
  group: string;
  students: number;
}

export interface TeacherStudent {
  id: string;
  fio: string;
  group: string;
  online?: boolean;
}

export interface AttendanceSlot {
  slotKey: string;
  subjectId: string;
  subject: string;
  type: string;
  day: number;
  dayName: string;
  start: string;
  end: string;
  room: string;
  groups: string[];
  matchKind?: 'live' | 'next' | 'fallback';
}

export interface AttendanceRecent {
  id: string;
  date: string;
  subjectId: string;
  subject: string;
  type: string;
  start: string;
  end: string;
  room: string;
  slotKey: string;
  groups: string[];
  present: number;
  absent: number;
  updatedAt: number;
}

export interface AttendanceContextResponse {
  date: string;
  curDay: number;
  curTime: string;
  subjects: TeacherSubject[];
  groups: TeacherGroup[];
  slots: AttendanceSlot[];
  suggested: AttendanceSlot | null;
  recent: AttendanceRecent[];
}

export interface AttendanceStudent {
  id: string;
  fio: string;
  firstName?: string;
  group: string;
  status: 'present' | 'absent' | null;
}

export interface AttendanceSessionResponse {
  session: {
    id: string | null;
    date: string;
    subjectId: string;
    subject: string;
    type: string;
    start: string;
    end: string;
    room: string;
    slotKey: string;
    groups: string[];
    updatedAt: number | null;
  };
  students: AttendanceStudent[];
}

export interface ClubItem {
  id: string;
  name: string;
  desc: string;
  icon: string;
  members: number;
  joined?: boolean;
  pending?: boolean;
  manage?: boolean;
  since?: number;
  meet?: { day: number; time: string; endTime?: string; place: string };
  requests?: Array<{ uid: string; fio: string; group?: string; at: number }>;
}

export interface ClubsResponse {
  items: ClubItem[];
  canCreate?: boolean;
  canJoin?: boolean;
  activity?: {
    totals: { hours: number; volunteerHours: number; events: number; clubs: number };
    history: Array<{ id: string; clubName: string; title: string; date: string; hours: number; present: boolean }>;
  };
}

export interface DormNews {
  id: string;
  tag: 'important' | 'info' | 'event';
  title: string;
  text?: string;
  author?: string;
  at: number;
}

export interface DormRequest {
  id: string;
  kind: 'repair' | 'complaint' | 'request';
  category?: string;
  room?: string;
  text: string;
  anon?: boolean;
  author?: string;
  status: 'new' | 'work' | 'done' | 'rejected';
  reply?: string;
  at: number;
}

export interface DormResponse {
  staff: boolean;
  news: DormNews[];
  requests: DormRequest[];
}

export interface PollItem {
  id: string;
  q: string;
  opts: string[];
  counts?: number[];
  total?: number;
  voted?: boolean;
  closed?: boolean;
  endsAt: number;
  audience: string;
  groups: string[];
}

export interface PollsResponse {
  items: PollItem[];
  manage: boolean;
}

export interface HelpTicket {
  id: string;
  category: string;
  text: string;
  status: 'new' | 'work' | 'done' | 'rejected';
  reply?: string;
  at: number;
}

export interface InboxItem {
  id: string;
  type: string;
  subject?: string;
  score?: number;
  text?: string;
  title?: string;
  day?: number;
  start?: string;
  end?: string;
  room?: string;
  read?: boolean;
  at: number;
}

export interface SessionItem {
  sid: string;
  current?: boolean;
  device?: string;
  ip?: string;
  createdAt?: number;
  lastSeen?: number;
}

export interface MobileBanner {
  id: string;
  title: string;
  subtitle?: string;
  tone?: 'accent' | 'ok' | 'warn' | 'danger';
  url?: string;
  route?: string;
}

export interface MobileDynamicTile {
  id: string;
  label: string;
  icon: string;
  roles?: UserRole[];
  url?: string;
  route?: string;
  badge?: string;
}

export interface MobileRemoteConfig {
  minVersion?: string;
  otaEnabled?: boolean;
  banners?: MobileBanner[];
  extraTiles?: MobileDynamicTile[];
  updatedAt?: string;
}
