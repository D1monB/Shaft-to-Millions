# Технічна архітектура (план під GDD v2)

Базові правила (рантайми, зрізи, безпека) описані в `CLAUDE.md` і `docs/architecture.md`. Тут лише те, як нові системи
GDD v2 лягають на наявний код. Нових фреймворків не додаємо.

## 1. Відповідність «сервіси GDD → наші фічі»

| Сервіс з GDD | У нас | Дія |
|---|---|---|
| PlayerDataService | `profile` (ProfileStore, схема v9) | Залишити |
| MiningService | `mining` | Додати Mining Power як гейт зон |
| InventoryService | `bag`, `equipment` | Залишити |
| EconomyService | `selling`, `upgrades`, `store`, `boosters` | Залишити; додати аналітику економіки |
| FactoryService | `line`, `drill`, `base` | Залишити; «Відправити нагору» замість носіння |
| WorldService | `layers`, `travel`, `lift`, `movement` | **Новий зріз `worlds`**, старі переходять на нього поступово |
| ExpeditionService | частково `events` (рейд-змагання) | **Новий зріз `raids`** |
| CreatureService | `progress` (приручення), `chests` (улюбленці) | Винести в зріз `creatures` при додаванні мутацій |
| QuestService | `quests`, `progress` | Залишити |
| TradingService | — | Не в MVP |
| AnalyticsService | — | **Новий зріз `analytics`** (обгортка над Roblox AnalyticsService) |

## 2. Світи (`worlds`)

```
shared/config/world/worlds.ts        WORLDS: Record<WorldId, { zones, ores, creatures, event, raid, unlock }>
shared/features/worlds/        чиста логіка: canEnterZone(profile, zone), unlockCost, migrateLayersToWorlds
server/features/worlds/        портал: валідація → серверний телепорт у точку прибуття (тег WorldArrival + атрибут)
client/features/worlds/        меню вибору світу, затемнення екрана 1–2 с
```

- Профіль: `unlockedWorlds: WorldId[]`, `unlockedZones: ZoneId[]`. Міграція v9→v10 переносить відкриті шари в зони. Тест на старі сейви обов'язковий.
- Телепорт робить лише сервер і проходить через `movement` (вікно `TELEPORT_SETTLE_SECONDS`), щоб анти-чит не карав гравця.
- Світи розміщені далеко один від одного в одному плейсі; StreamingEnabled вантажить лише поточний. Окремі плейси — лише якщо пам'ять не вкладеться в бюджет (`MOBILE_PERFORMANCE.md`).

## 3. Рейди (`raids`)

```
shared/features/raids/   стан-машина: Lobby → Countdown → Room1 → Room2 → Boss → Rewards | Failed
                         формули: bossHp(partySize), damage(miningPower), rewardRoll(seed) — усе з тестами
server/features/raids/   лобі й телепорт (у хабі); таймери, шкода й нагороди (на сервері рейду)
client/features/raids/   HUD рейду, смуга HP боса, телеграфи атак (червоні кола), екран нагород
```

- Стан рейду живе **лише в пам'яті сервера** (тимчасовий стан). У профіль пишеться тільки нагорода, атомарно, один раз (ідентифікатор забігу проти дублювання).
- Удар по босу = той самий `MINE_HIT` за правилами кулдауну; сервер перевіряє відстань до слабкого місця.
- Рейд — окремий place тієї ж гри, reserved server на групу (`TeleportService:ReserveServer`). Код той самий репозиторій:
  другий Rojo-проєкт або перевірка `game.PlaceId` (вирішити перед початком).
- Група й ідентифікатор забігу — через MemoryStore (пише лише сервер). TeleportData з клієнта не довіряємо.
- ProfileStore: перед телепортом сесію зберегти й відпустити коректно; сервер рейду чекає на блокування.
- Перед роботою перевірити документацію: TeleportService, MemoryStoreService.
- Вихід гравця посеред рейду: решта продовжують, HP боса не перераховується вниз (без експлойту «вийди, щоб полегшити»).

## 4. Аналітика (`analytics`)

Сервер шле події через Roblox `AnalyticsService`: воронка онбордингу (`LogOnboardingFunnelStepEvent`),
економіка (`LogEconomyEvent`), кастомні (`LogCustomEvent`). Перелік подій: `ECONOMY_DESIGN.md` → «Метрики».
Без персональних даних. Перед реалізацією завантаж скіл `rbx-instrument-analytics` (Studio MCP).

## 5. Політики й регіони

`PolicyService.GetPolicyInfoForPlayerAsync` кешується на сесію в сервері; від нього залежать платні випадкові
предмети, реклама й торгівля предметами, купленими за Robux. Деталі: `COMPLIANCE.md`.

## 6. Залежності, яких уникаємо

Фічі не імпортують внутрішнощі одна одної (ESLint). `raids` використовує `mining` лише через його `index.ts`.
`worlds` не знає про `raids`; рейд знаходить свій світ з конфігу.
