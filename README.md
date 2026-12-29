# pilates-mcp

pilatesrehberi.com (TR) ve pilatesstudios.uk (UK) için herkese açık MCP sunucusu (IT-1970). Tek süreç iki siteye hizmet eder; site, isteğin geldiği alan adından belirlenir ve iki ülkenin verisi karışmaz.

| Adres | Site |
|---|---|
| `https://mcp.pilatesrehberi.com/mcp` | TR (`pr-tr`, TL) |
| `https://mcp.pilatesstudios.uk/mcp` | UK (`ps-gb`, GBP) |

- `/mcp`: hesapsız araçlar. Stüdyo, bölge, tür ve fiyat araması; talep ve stüdyo kaydı taslağı.
- `/account/<anahtar>`: stüdyo hesabı araçları. Anahtar panelde Hesap & Güvenlik sayfasında üretilir, yalnız kendi stüdyosunda geçerlidir, 90 gün sürer.
- `/health`: sağlık kontrolü. Tanınmayan alan adı 421 alır.

## Kurallar
- Taslak hiçbir şey göndermez: 7 gün geçerli, tek kullanımlık bir link döner. Kişi linki açar, onay kutularını kendi işaretler ve gönderir.
- Sağlık bilgisi içeren taslak reddedilir.
- Ödeme, iade, silme, ekip ve izin işlemleri yoktur; yetkili kontrol pilates-api tarafındadır (`src/modules/auth/domain/studio-assistant-routes.ts`).
- Fiyat aralığı araçlarında kaynak metni kullanıcıya verilmez.

## Çalıştırma
```bash
npm ci
cp .env.example .env   # değerleri doldur, sonra ortam değişkeni olarak ver
DEFAULT_PROJECT=pr-tr PORT=3911 npm start
npm run typecheck && npm test
npx tsx scripts/smoke.ts http://localhost:3911/mcp mcp.pilatesrehberi.com   # yalnız okur
```

## Yayın
Sıra: pilates-api migration → pilates-api → bu servis → panel, vitrinler, yönetim.
Dokploy'da Dockerfile ile kurulur, port 3000, iki alan adı da aynı uygulamaya bağlanır. `ASSISTANT_MCP_SERVER_KEY` pilates-api ile aynı değer olmalıdır (en az 32 karakter).
