# Kitenge House — mfumo wa duka

**Portfolio:** [Zuberisalehe](https://zuberisalehe.github.io/my-website/) · [GitHub profile](https://github.com/zuberisalehe)


> Mfumo wa mauzo, bidhaa/stock, madeni, arifa za stock ndogo na ripoti za siku/mwezi. Unaweza kutumika kama demo kwenye kifaa kimoja au kuunganishwa na Supabase ili admin na muuzaji washirikiane data.

## Mtiririko wa kazi mtandaoni

1. Mmiliki anafungua akaunti, anaunda duka, kisha anaongeza bidhaa na stock.
2. Muuzaji anafungua akaunti yake na kujiunga kwa msimbo wa mwaliko unaoonekana kwenye menyu ya akaunti ya admin.
3. Muuzaji anarekodi mauzo kwenye POS. Database hukagua stock na kuhifadhi mauzo kwa hatua moja; mauzo ya deni huongeza deni la mteja.
4. Paneli ya admin inasasisha data kutoka database kila baada ya sekunde 12, ikijumuisha mauzo, ripoti na tahadhari za stock.

## Kuandaa toleo la mtandaoni

1. Tengeneza mradi wa Supabase. Kwenye **SQL Editor**, fungua na utekeleze faili `supabase/schema.sql`.
2. Kwenye mipangilio ya API ya mradi, nakili **Project URL** na **publishable key**. Weka thamani hizo kwenye `config.js` sehemu za `supabaseUrl` na `supabasePublishableKey`.
3. Kwenye PowerShell, endesha `.\prepare-deploy.ps1`, kisha `npx wrangler deploy --config wrangler.toml` kutoka kwenye folder la mradi. Kwa kompyuta ambayo haijaidhinisha Cloudflare CLI, endesha `npx wrangler login` mara moja kwanza. `wrangler.toml` inaelekeza deploy kwenye Worker iliyopo `kitenge-house-pos-app` ili link yake ibaki ileile.
4. Fungua link ya Pages, jisajili kama msimamizi na uunde duka. Kisha tengeneza akaunti ya muuzaji na mpe msimbo wa mwaliko kutoka menyu yako ya akaunti.

Supabase hutumia ruhusa za Row Level Security kwenye database. Publishable key inaweza kuwekwa kwenye app ya browser ikiwa RLS na ruhusa za jedwali zimewekwa; **usiweke service role/secret key kwenye `config.js`**. Tazama [mwongozo rasmi wa Supabase kuhusu usalama wa data](https://supabase.com/docs/guides/database/secure-data) na [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/).

## Kinga za usalama

- `_headers` ina CSP inayoruhusu script za app pekee, pamoja na headers za kuzuia framing, MIME sniffing na referrer leakage. Inahitaji kupelekwa pamoja na `dist` ili ianze kutumika mtandaoni.
- Supabase JS imefungwa kwenye toleo maalum na kuhudumiwa kutoka `vendor/`; app haitoi tena script ya SDK kutoka CDN inayoelea.
- Service worker huhifadhi mafaili ya public app shell pekee, na ripoti za CSV hutanguliza alama ya apostrophe kwenye thamani zinazoweza kutafsiriwa kama spreadsheet formula.
- Jedwali la duka lina RLS na haliruhusu browser kusoma au kubadilisha rows moja kwa moja; RPC za database hukagua `auth.uid()` na jukumu la duka.
- Supabase Auth inapaswa kutumia nenosiri la angalau herufi 8, uthibitisho wa email na secure password changes. Ulinzi wa nenosiri lililovuja unahitaji mpango wa Supabase Pro au zaidi.

## Kusakinisha kwenye simu

App inatumia Progressive Web App (PWA), kwa hiyo inaweza kuwekwa kwenye skrini ya simu kutoka kwenye link yake bila Play Store. Kwenye Android fungua link kwa Chrome, kisha tumia **Sakinisha app** inayoonekana ndani ya app au menyu ya kivinjari (**⋮ → Install app**). Kwenye iPhone/iPad fungua link kwa Safari, bonyeza **Share → Add to Home Screen → Add**. App shell huhifadhiwa kwa kufunguka tena, lakini kuingia, kuona data ya duka na kusawazisha mauzo kunahitaji intaneti.

## Email za madeni

Fomu ya Madeni huhifadhi aina ya deni, hali, kiasi kilicholipwa na email ya mtu. Hali na salio huonekana kwenye paneli. Email hutumwa baada ya kurekodi deni, kuhariri deni au kuhifadhi malipo. Email inajumuisha kiasi cha deni, kilicholipwa, salio, hali na tarehe ya kulipa.

> **Utumaji wa email unahitaji usanidi wa mara moja.** Browser haitumi barua moja kwa moja: Edge Function `send-debt-notification` tayari imesambazwa kwenye mradi wa Supabase `crnfpmiovwylqplbvbxb`, na source yake iko kwenye `supabase/functions/send-debt-notification/index.ts`. Deni litahifadhiwa hata kama email haikutumwa. Email itaanza kutoka baada ya Resend domain kuthibitishwa na secrets kuwekwa.

1. Fungua akaunti ya [Resend](https://resend.com/), ongeza domain yako kwenye ukurasa wa Domains, kisha weka DNS records zinazoonyeshwa na usubiri domain ithibitishwe. Tengeneza API key ya kutuma email.
2. Fungua [Supabase Function Secrets](https://supabase.com/dashboard/project/crnfpmiovwylqplbvbxb/functions/secrets) na ongeza `RESEND_API_KEY` pamoja na `DEBT_EMAIL_FROM`, mfano `Kitenge House <madeni@domain-yako>`. Tumia API key kwenye ukurasa huo pekee; **usiweke kwenye `config.js` au kuituma kwenye chat**.
3. Edge Function tayari imesambazwa kwenye project hii. Kwa project nyingine, tumia [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started): `supabase login`, `supabase link --project-ref PROJECT_REF`, kisha `supabase functions deploy send-debt-notification`.
4. Jaribu kurekodi deni kwa email unayoweza kufungua, kisha hakiki inbox na paneli ya Resend.

Function inakagua JWT na nafasi ya admin kabla ya kutuma; inasoma deni kutoka data ya duka iliyohifadhiwa. Tazama [mwongozo wa Supabase Edge Functions na secrets](https://supabase.com/docs/guides/functions/secrets) na [mwongozo wa Resend wa kutuma email](https://resend.com/docs/send-with-nodejs).

## Demo ya kifaa kimoja

Ikiwa `config.js` haina Supabase URL na publishable key, app hufunguka kama demo na huhifadhi taarifa kwenye browser hiyo pekee kupitia `localStorage`. Kubadilisha Admin/Muuzaji kwenye demo ni kwa kuonyesha mtiririko wa kazi tu; si akaunti salama, na data haishirikishwi na simu nyingine. Demo ina bidhaa na miamala ya mfano. Duka jipya la mtandaoni huanza bila bidhaa au historia ya mauzo ya mfano.

## Mambo ya kuzingatia

- Sarafu ya UI inadhibitiwa kwenye `config.js`: badili `currencySymbol` na `numberLocale` kulingana na nchi ya duka.
- Arifa za stock na madeni yaliyozidi tarehe huonekana ndani ya paneli. SMS/push notification bado haijaunganishwa.
- Backup ya data inapaswa kuwekwa kwenye ratiba ya mradi wako wa Supabase.
