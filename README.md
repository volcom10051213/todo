# Supabase ToDo MVP

Supabase を使ったシンプルな ToDo アプリです。ブラウザだけで動作し、以下の機能を実装しています。

- タスク追加
- タスク一覧表示
- 完了状態の切り替え
- タスク削除
- タスク編集
- 未完了 / 完了済みの分割表示
- 作成日順の並び替え
- 未完了のみ表示フィルタ

## ファイル構成

- `index.html` - 画面レイアウト
- `styles.css` - レスポンシブ対応のスタイル
- `app.js` - Supabase 接続と CRUD 処理
- `supabase.sql` - Supabase 側に作成するテーブル / ポリシー

## 使い方

1. Supabase プロジェクトを作成する。
2. Supabase の SQL Editor に `supabase.sql` の内容を貼り付けて実行する。
3. `index.html` をブラウザで開く。
4. 画面上部の「Supabase接続設定」に以下を入力する。
   - Supabase URL
   - Supabase Anon Key
5. 設定を保存すると ToDo の CRUD が使えるようになる。

## 補足

- 現在は MVP として匿名利用しやすい構成です。
- 将来的にログイン機能を追加する場合は、`supabase.sql` のポリシーを `auth.uid() = user_id` ベースに変更してください。
- `user_id` カラムは認証追加時にそのまま利用できます。
