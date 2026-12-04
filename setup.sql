-- ─────────────────────────────────────────────────────────────
--  MessMate PostgreSQL Setup Script
--  Run this ONCE before starting the Go server.
--
--  How to run:
--    psql -U postgres -f setup.sql
-- ─────────────────────────────────────────────────────────────

-- 1. Create a dedicated database user (role)
--    This user owns the messmate_db database.
CREATE USER messmate WITH PASSWORD 'messmate123';

-- 2. Create the database, owned by that user
CREATE DATABASE messmate_db
    OWNER       messmate
    ENCODING    'UTF8'
    LC_COLLATE  'en_US.UTF-8'
    LC_CTYPE    'en_US.UTF-8'
    TEMPLATE    template0;

-- 3. Grant all privileges on the database to the user
GRANT ALL PRIVILEGES ON DATABASE messmate_db TO messmate;

-- ─────────────────────────────────────────────────────────────
--  GORM's AutoMigrate (run on server startup) will create
--  all the tables automatically. But for reference, here is
--  the full schema that gets created:
-- ─────────────────────────────────────────────────────────────

-- Connect to the new database first:
-- \c messmate_db

-- TABLE: admins
-- Stores mess owners (one per mess business)
--
-- CREATE TABLE admins (
--     id           BIGSERIAL    PRIMARY KEY,
--     created_at   TIMESTAMPTZ,
--     updated_at   TIMESTAMPTZ,
--     deleted_at   TIMESTAMPTZ,            -- soft delete (GORM)
--     name         TEXT         NOT NULL,
--     email        TEXT         NOT NULL UNIQUE,
--     phone        TEXT         NOT NULL,
--     password     TEXT         NOT NULL,  -- bcrypt hash, never plaintext
--     mess_name    TEXT         NOT NULL,
--     logo_url     TEXT,
--     is_open      BOOLEAN      NOT NULL DEFAULT true
-- );

-- TABLE: users
-- Stores customers who order food
--
-- CREATE TABLE users (
--     id           BIGSERIAL    PRIMARY KEY,
--     created_at   TIMESTAMPTZ,
--     updated_at   TIMESTAMPTZ,
--     deleted_at   TIMESTAMPTZ,
--     name         TEXT         NOT NULL,
--     phone        TEXT         NOT NULL UNIQUE,
--     address      TEXT         NOT NULL,
--     password     TEXT         NOT NULL   -- bcrypt hash
-- );

-- TABLE: menu_items
-- The admin's saved food catalogue (master list)
-- Admin adds dishes here once; reuses them daily.
--
-- CREATE TABLE menu_items (
--     id           BIGSERIAL    PRIMARY KEY,
--     created_at   TIMESTAMPTZ,
--     updated_at   TIMESTAMPTZ,
--     deleted_at   TIMESTAMPTZ,
--     admin_id     BIGINT       NOT NULL REFERENCES admins(id),
--     name         TEXT         NOT NULL,
--     description  TEXT,
--     price        NUMERIC      NOT NULL,
--     image_url    TEXT,
--     category     TEXT         NOT NULL DEFAULT 'both',  -- lunch | dinner | both
--     is_available BOOLEAN      NOT NULL DEFAULT true
-- );

-- TABLE: daily_menus
-- Links which menu_items are active for today's lunch/dinner.
-- Admin picks from menu_items and publishes here each day.
--
-- CREATE TABLE daily_menus (
--     id           BIGSERIAL    PRIMARY KEY,
--     created_at   TIMESTAMPTZ,
--     updated_at   TIMESTAMPTZ,
--     deleted_at   TIMESTAMPTZ,
--     admin_id     BIGINT       NOT NULL REFERENCES admins(id),
--     menu_item_id BIGINT       NOT NULL REFERENCES menu_items(id),
--     date         DATE         NOT NULL,       -- today's date (truncated)
--     meal_type    TEXT         NOT NULL,       -- lunch | dinner
--     is_active    BOOLEAN      NOT NULL DEFAULT true,
--     UNIQUE (admin_id, menu_item_id, date, meal_type)
-- );

-- TABLE: orders
-- One row per customer order
--
-- CREATE TABLE orders (
--     id           BIGSERIAL    PRIMARY KEY,
--     created_at   TIMESTAMPTZ,
--     updated_at   TIMESTAMPTZ,
--     deleted_at   TIMESTAMPTZ,
--     user_id      BIGINT       NOT NULL REFERENCES users(id),
--     admin_id     BIGINT       NOT NULL REFERENCES admins(id),
--     meal_type    TEXT         NOT NULL,         -- lunch | dinner
--     status       TEXT         NOT NULL DEFAULT 'placed',
--                                                 -- placed | confirmed |
--                                                 -- out_for_delivery | delivered | cancelled
--     total_amount NUMERIC      NOT NULL,
--     notes        TEXT
-- );

-- TABLE: order_items
-- Line items inside an order (many per order)
--
-- CREATE TABLE order_items (
--     id           BIGSERIAL    PRIMARY KEY,
--     created_at   TIMESTAMPTZ,
--     updated_at   TIMESTAMPTZ,
--     deleted_at   TIMESTAMPTZ,
--     order_id     BIGINT       NOT NULL REFERENCES orders(id),
--     menu_item_id BIGINT       NOT NULL REFERENCES menu_items(id),
--     quantity     INT          NOT NULL DEFAULT 1,
--     price        NUMERIC      NOT NULL  -- price snapshot at time of order
-- );
