# read_later_notify

> [!WARNING]
> 本コードはOIDCおよびマイクロサービスの練習目的で作成されたものです。Keycloakがdevモードで動作していること、POST `notification/:id`エンドポイントにてJWT検証が未実装であること、ブラウザがJWTトークンを持つことなど、そのまま一般公開すべきでない構成となっている点に注意してください。

後で読もうと思った記事などをシステムに登録すると、設定日時(誤差10分)にDiscordへリマインダーが送られるシステムです。

![WebUI画面スクリーンショット](/docs/assets/front_main.png)

## セットアップ

Keycloak側で

- `read_later_notify` realmを作成すること、
- `read_later_notify` clientをユーザー向けログイン画面用として作成すること
- `webhook_sender` clientをWebhook送信サービスが通知管理サービスへ問い合わせるために(Authentication flow項目にてService Account rolesが有効になった)を作成し、Credential項目にてsecretを入手すること
- Realm roleとして`view_all_users`を作成し、`webhook_sender`clientのService Account Rolesとして付与すること

次に、

- `docker-compose.yml`と同じ階層にて`.env`を作成する(`.env.example`を参照してください)

## 構成

![システム構成](/docs/assets/system_structure.png)

## その他

特にフロントエンド側においてGPT-5.2-Codexによるコードが使用されています
