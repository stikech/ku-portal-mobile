<div align="center">
  <img src="assets/icon.png" alt="KU Portal" width="96" />
  <h1>KU Portal Mobile</h1>
  <p>Нативное мобильное приложение <b>Kozybayev University</b> (React Native · TypeScript · Expo) с тихими OTA-обновлениями без переустановки.</p>

  <p>
    <a href="https://github.com/stikech/ku-portal-mobile/releases/latest/download/ku-portal-android.apk">
      <img src="https://img.shields.io/badge/%D0%A1%D0%BA%D0%B0%D1%87%D0%B0%D1%82%D1%8C_%D0%BD%D0%B0_Android-.APK-05a4ba?style=for-the-badge&logo=android&logoColor=white" alt="Скачать на Android (.apk)" height="44" />
    </a>
    &nbsp;&nbsp;
    <a href="https://github.com/stikech/ku-portal-mobile/releases/latest/download/ku-portal-ios.ipa">
      <img src="https://img.shields.io/badge/%D0%A1%D0%BA%D0%B0%D1%87%D0%B0%D1%82%D1%8C_%D0%BD%D0%B0_iOS-.IPA-17202b?style=for-the-badge&logo=apple&logoColor=white" alt="Скачать на iOS (.ipa)" height="44" />
    </a>
  </p>

  <p>
    <a href="https://github.com/stikech/ku-portal-mobile/releases/latest">Все релизы и версии</a>
    &nbsp;·&nbsp;
    <a href="https://stikech.github.io/ku-portal-mobile/">Страница скачивания и статус OTA</a>
  </p>
</div>

---

## Установка на телефон

- **Android (`.apk`):** нажмите кнопку **«Скачать на Android»** выше, откройте скачанный файл `ku-portal-android.apk` и подтвердите установку.
- **iOS (`.ipa`):** нажмите кнопку **«Скачать на iOS»** выше и установите `ku-portal-ios.ipa` через **AltStore**, **SideStore**, **Sideloadly** или подпишите своим сертификатом Apple Developer.

> После первой установки переустанавливать приложение не нужно — новые кнопки, экраны и правки прилетают автоматически по OTA.

---

## Как работают автоматические обновления (без скачивания APK/IPA)

В приложении работают сразу **два уровня** автообновления:

### 1. Тихие OTA-обновления интерфейса (`expo-updates` Protocol v1)
1. Вы добавляете новую кнопку, экран или правку в этот репозиторий и делаете `git push origin main`.
2. GitHub Actions ([`.github/workflows/ota-publish.yml`](.github/workflows/ota-publish.yml)) автоматически собирает новые Hermes-бандлы (`android` + `ios`), считает SHA-256 хеши и публикует их на **GitHub Pages** (`https://stikech.github.io/ku-portal-mobile/ota/`).
3. Сервер `ku-portal` (`GET /api/mobile/ota`) отдаёт этот манифест с заголовками `expo-protocol-version: 1`.
4. Установленное приложение на телефоне при запуске (и при возврате из фона) **само тихо скачивает** обновление и применяет его — новая кнопка появляется у всех пользователей без переустановки приложения.

### 2. Динамические плитки и баннеры с сервера (SDUI)
При каждом запуске и обновлении главной экран запрашивает `GET /api/mobile/config` с сервера `ku-portal` (`data/mobile-config.json`), поэтому баннеры и дополнительные плитки на главной можно менять вообще без пересборки.

---

## Что реализовано в приложении

- **Вход, регистрация и 2FA** (`LoginScreen`), выбор сервера API (по умолчанию `https://ku-portal.alwaysdata.net`, можно переключить на локальный `10.0.2.2:3001` / `127.0.0.1:3001`).
- **Главная (`HomeScreen`):** приветствие, колокольчик уведомлений, баннер Kozybayev University с талисманом-птицей, виджет GPA-кольца и ближайшей пары, плитки сервисов, динамические баннеры/плитки.
- **Рейтинг (`RatingScreen`):** карточка с кольцом балла, прогресс-бары по предметам, модальное окно 15 недель с закреплённой «Общей оценкой» и рейтинг группы.
- **Расписание (`ScheduleScreen`):** дни недели Пн–Сб, карточки пар + добавление занятий у преподавателя.
- **Успеваемость (`GradesScreen`):** средний балл и история оценок.
- **Посещаемость преподавателя (`TeacherAttendanceScreen`):** Anki-карточки со свайпами «Здесь» / «Нет», автоопределение текущей/совместной лекции, отмена, список с кнопкой «Здесь» для опоздавших и выгрузка Excel (`.xlsx`) с нативным меню «Поделиться».
- **Оценки преподавателя (`TeacherGradesScreen`):** выбор предмета, группы, недели 1–15, выставление оценок и создание предметов.
- **Кампус:** Клубы (`ClubsScreen`), Общежитие (`DormScreen`), Голосование (`VotingScreen`), Помощь (`HelpScreen`), Уведомления (`NotificationsScreen`).
- **KU Message и Онлайн-экзамен (`ExternalAppsScreen`):** бесшовный вход по одноразовому SSO-коду.
- **Кабинет (`ProfileScreen`):** 6 цветовых палитр, Светлая / Тёмная / Системная тема, RU / KK / EN языки, приватность, смена пароля, сеансы, карточка статуса OTA и ручная проверка обновлений.

---

## Локальная разработка и сборка релизов

```bash
npm install --legacy-peer-deps
npm run typecheck
npm test
npm start
```

Чтобы пересобрать и обновить файлы `ku-portal-android.apk` и `ku-portal-ios.ipa` в релизах, запустите workflow **Build & Release Mobile Apps (Android + iOS)** во вкладке **Actions** или запушьте тег (`git tag v1.0.1 && git push --tags`).
