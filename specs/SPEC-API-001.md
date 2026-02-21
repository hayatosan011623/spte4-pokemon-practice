# SPEC-API-001: バックエンドAPI・DBスキーマ定義

## メタ情報

| 項目 | 値 |
|------|-----|
| 仕様ID | SPEC-API-001 |
| ステータス | DRAFT |
| 作成日 | 2025-XX-XX |
| 最終更新 | 2025-XX-XX |
| Phase | 1 |
| 優先度 | MUST |
| 関連仕様 | SPEC-DATA-001, SPEC-DATA-002 |

## 1. 概要

Next.jsフロントエンドから呼び出すFastAPIのREST APIエンドポイント群と、MySQL 8のテーブル定義を規定する。セーブ/ロード、ユーザー認証、監査ログを含む。

---

## 2. テーブル定義（MySQL 8）

### 2-1. users テーブル

```sql
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),

    INDEX idx_username (username),
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### 2-2. save_data テーブル

```sql
CREATE TABLE save_data (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    slot INT NOT NULL DEFAULT 1,          -- セーブスロット番号（1-3）
    game_state JSON NOT NULL,             -- ゲーム状態の全データ
    data_hash VARCHAR(64) NOT NULL,       -- SHA-256（改竄検出用）
    play_time_seconds INT NOT NULL DEFAULT 0,
    badge_count INT NOT NULL DEFAULT 0,
    pokedex_count INT NOT NULL DEFAULT 0,
    saved_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),

    UNIQUE KEY uk_user_slot (user_id, slot),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### 2-3. game_state JSON スキーマ

```typescript
interface GameState {
  version: number;             // セーブデータバージョン（1=赤緑, 2=金銀）
  player: {
    name: string;
    position: { mapId: string; x: number; y: number; };
    money: number;
    badges: string[];          // 取得済みバッジID
  };
  party: PartyPokemon[];       // 手持ちポケモン（最大6匹）
  pc: PartyPokemon[];          // PCに預けたポケモン
  bag: { itemId: string; quantity: number; }[];
  pokedex: { pokemonId: number; seen: boolean; caught: boolean; }[];
  storyFlags: Record<string, boolean>;  // ストーリー進行フラグ
  playTimeSeconds: number;
}

interface PartyPokemon {
  pokemonId: number;           // 図鑑番号
  nickname: string | null;
  level: number;
  exp: number;
  currentHp: number;
  stats: { hp: number; attack: number; defense: number; speed: number; special: number; };
  moves: { moveId: number; currentPp: number; }[];
  status: 'none' | 'poison' | 'paralysis' | 'sleep' | 'burn' | 'freeze';
}
```

### 2-4. audit_logs テーブル

```sql
CREATE TABLE audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    timestamp DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    user_id VARCHAR(36),
    method VARCHAR(10) NOT NULL,
    endpoint VARCHAR(255) NOT NULL,
    status_code INT NOT NULL,
    duration_ms DECIMAL(10,2),
    ip_address VARCHAR(45),
    user_agent VARCHAR(500),
    request_body_hash VARCHAR(64),
    data_change_type ENUM('none', 'create', 'update', 'delete') DEFAULT 'none',

    INDEX idx_timestamp (timestamp),
    INDEX idx_user_id (user_id),
    INDEX idx_endpoint (endpoint)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- イミュータブル制約: UPDATE/DELETE を禁止
DELIMITER //
CREATE TRIGGER prevent_audit_update BEFORE UPDATE ON audit_logs
FOR EACH ROW BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is immutable';
END //
CREATE TRIGGER prevent_audit_delete BEFORE DELETE ON audit_logs
FOR EACH ROW BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is immutable';
END //
DELIMITER ;
```

---

## 3. APIエンドポイント定義

### 3-1. 認証 API

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/auth/register` | ユーザー登録 | 不要 |
| POST | `/api/auth/login` | ログイン（JWT発行） | 不要 |
| GET | `/api/auth/me` | 現在のユーザー情報取得 | 必要 |

#### POST /api/auth/register

```
Request:
{
  "username": "satoshi",
  "email": "satoshi@example.com",
  "password": "password123"
}

Response 201:
{
  "id": "uuid-...",
  "username": "satoshi",
  "email": "satoshi@example.com"
}

Response 409:
{ "detail": "Username already exists" }
```

#### POST /api/auth/login

```
Request:
{
  "username": "satoshi",
  "password": "password123"
}

Response 200:
{
  "access_token": "eyJhbG...",
  "token_type": "bearer"
}

Response 401:
{ "detail": "Invalid credentials" }
```

### 3-2. セーブ/ロード API

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/save` | セーブデータ保存 | 必要 |
| GET | `/api/save` | セーブデータ一覧取得 | 必要 |
| GET | `/api/save/{slot}` | 指定スロットのロード | 必要 |
| DELETE | `/api/save/{slot}` | セーブデータ削除 | 必要 |

#### POST /api/save

```
Request:
{
  "slot": 1,
  "gameState": { ... }  // GameState型に準拠
}

Response 200:
{
  "message": "saved",
  "slot": 1,
  "hash": "sha256-...",
  "savedAt": "2025-01-01T00:00:00Z"
}

Response 400:
{ "detail": "Invalid game state" }
```

#### GET /api/save/{slot}

```
Response 200:
{
  "slot": 1,
  "gameState": { ... },
  "hash": "sha256-...",
  "playTimeSeconds": 3600,
  "badgeCount": 1,
  "savedAt": "2025-01-01T00:00:00Z"
}

Response 404:
{ "detail": "No save data found" }

Response 409:
{ "detail": "Save data integrity check failed" }
```

### 3-3. 管理 API（Phase 2）

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/admin/audit-logs` | 監査ログ検索 | 管理者 |
| GET | `/api/admin/stats` | システム統計 | 管理者 |

---

## 4. 認証方式

- **JWT（JSON Web Token）**
- アルゴリズム: HS256
- 有効期限: 24時間
- ペイロード: `{ "sub": "user_id", "username": "satoshi", "is_admin": false }`
- Authorization ヘッダー: `Bearer {token}`
- パスワードハッシュ: bcrypt

---

## 5. エラーレスポンス形式

全エンドポイント共通：

```json
{
  "detail": "エラーメッセージ"
}
```

| ステータス | 意味 |
|-----------|------|
| 400 | リクエスト不正（バリデーションエラー） |
| 401 | 未認証（トークンなし or 期限切れ） |
| 403 | 権限不足（管理者APIに一般ユーザー） |
| 404 | リソースなし |
| 409 | 競合（重複登録、データ整合性エラー） |
| 500 | サーバーエラー |

---

## 6. 受入基準

- **AC-1**: POST /api/auth/register でユーザー登録し、login でJWTが返る
- **AC-2**: POST /api/save で保存し、GET /api/save/{slot} で同一データがロードできる
- **AC-3**: セーブデータのハッシュが不一致の場合、409エラーが返る
- **AC-4**: 無効なJWTで /api/save にアクセスすると401が返る
- **AC-5**: 全APIリクエストが audit_logs に記録される
- **AC-6**: audit_logs テーブルの UPDATE/DELETE が拒否される

## 7. テスト方針

| テスト層 | ファイル | 検証内容 |
|---------|---------|---------|
| 単体 | `backend/tests/test_auth.py` | 認証ロジック |
| 単体 | `backend/tests/test_save.py` | セーブ/ロード + ハッシュ検証 |
| 統合 | `backend/tests/test_api_integration.py` | API全エンドポイントの結合テスト |
| 統合 | `frontend/tests/integration/save-load.test.ts` | フロント→API→DB→フロントの往復 |

## 8. 実装先

| ファイル | 内容 |
|---------|------|
| `backend/app/models.py` | SQLAlchemy モデル（User, SaveData, AuditLog） |
| `backend/app/schemas.py` | Pydantic スキーマ |
| `backend/app/routers/auth.py` | 認証API |
| `backend/app/routers/save.py` | セーブ/ロードAPI |
| `backend/app/middleware/auth.py` | JWT認証ミドルウェア |
| `backend/app/middleware/audit_log.py` | 監査ログミドルウェア |
| `backend/alembic/versions/001_initial.py` | 初回マイグレーション |
| `frontend/src/lib/api.ts` | フロントエンド APIクライアント |
| `frontend/src/game/types/SaveData.ts` | GameState, PartyPokemon 型定義 |

## 9. 更新履歴

| 日付 | 変更内容 | 変更者 |
|------|---------|--------|
| 2025-XX-XX | 初版作成 | Claude Code |
