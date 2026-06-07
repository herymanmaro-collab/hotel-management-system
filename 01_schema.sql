-- =============================================================
-- HOTEL MANAGEMENT SYSTEM — PostgreSQL Database Schema
-- Phase 1, Instruction #1
-- All 13 entities | Foreign Keys | Indexes | RBAC-aware
-- =============================================================

-- ─────────────────────────────────────────────
-- EXTENSIONS
-- ─────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid(), crypt()

-- =============================================================
-- 1. HOTEL
-- =============================================================
CREATE TABLE hotel (
    hotel_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(150)    NOT NULL,
    address         TEXT            NOT NULL,
    phone           VARCHAR(20),
    email           VARCHAR(100),
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 2. ROOM
-- =============================================================
CREATE TYPE room_style_enum  AS ENUM ('Standard', 'Deluxe', 'Family', 'Business Suite');
CREATE TYPE room_status_enum AS ENUM ('Available', 'Occupied', 'Dirty', 'Under Maintenance', 'Reserved');

CREATE TABLE room (
    room_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hotel_id        UUID            NOT NULL REFERENCES hotel(hotel_id) ON DELETE CASCADE,
    room_number     VARCHAR(10)     NOT NULL,
    style           room_style_enum NOT NULL,
    status          room_status_enum NOT NULL DEFAULT 'Available',
    price_per_night NUMERIC(10,2)   NOT NULL CHECK (price_per_night > 0),
    floor           SMALLINT,
    capacity        SMALLINT        NOT NULL DEFAULT 2,
    description     TEXT,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    UNIQUE (hotel_id, room_number)
);

-- Indexes for sub-second room search
CREATE INDEX idx_room_status        ON room(status);
CREATE INDEX idx_room_style         ON room(style);
CREATE INDEX idx_room_hotel         ON room(hotel_id);
CREATE INDEX idx_room_price         ON room(price_per_night);
CREATE INDEX idx_room_search        ON room(hotel_id, status, style, price_per_night);

-- =============================================================
-- 3. ROOM KEY
-- =============================================================
CREATE TABLE room_key (
    key_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id         UUID            NOT NULL REFERENCES room(room_id) ON DELETE CASCADE,
    barcode         VARCHAR(100)    NOT NULL UNIQUE,
    is_active       BOOLEAN         NOT NULL DEFAULT FALSE,
    issued_at       TIMESTAMPTZ,
    deactivated_at  TIMESTAMPTZ,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_room_key_room      ON room_key(room_id);
CREATE INDEX idx_room_key_active    ON room_key(is_active);

-- =============================================================
-- 4. GUEST
-- =============================================================
CREATE TABLE guest (
    guest_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name      VARCHAR(80)     NOT NULL,
    last_name       VARCHAR(80)     NOT NULL,
    email           VARCHAR(150)    NOT NULL UNIQUE,
    phone           VARCHAR(20),
    address         TEXT,
    id_type         VARCHAR(50),    -- Passport, National ID, etc.
    id_number       VARCHAR(80),
    password_hash   TEXT            NOT NULL,
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_guest_email        ON guest(email);
CREATE INDEX idx_guest_name         ON guest(last_name, first_name);

-- =============================================================
-- 5. EMPLOYEE
-- =============================================================
CREATE TYPE employee_role_enum AS ENUM (
    'Receptionist', 'Manager', 'Housekeeper',
    'Administrator', 'Accountant', 'Maintenance', 'Cashier'
);

CREATE TABLE employee (
    employee_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hotel_id        UUID            NOT NULL REFERENCES hotel(hotel_id) ON DELETE CASCADE,
    first_name      VARCHAR(80)     NOT NULL,
    last_name       VARCHAR(80)     NOT NULL,
    email           VARCHAR(150)    NOT NULL UNIQUE,
    phone           VARCHAR(20),
    position        employee_role_enum NOT NULL,
    password_hash   TEXT            NOT NULL,
    is_active       BOOLEAN         NOT NULL DEFAULT TRUE,
    hired_at        DATE,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_employee_email     ON employee(email);
CREATE INDEX idx_employee_role      ON employee(position);
CREATE INDEX idx_employee_hotel     ON employee(hotel_id);

-- =============================================================
-- 6. ROOM BOOKING
-- =============================================================
CREATE TYPE booking_status_enum AS ENUM (
    'Pending', 'Confirmed', 'Checked-In', 'Checked-Out', 'Cancelled', 'No-Show'
);

CREATE TABLE room_booking (
    booking_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    guest_id            UUID            NOT NULL REFERENCES guest(guest_id) ON DELETE RESTRICT,
    room_id             UUID            NOT NULL REFERENCES room(room_id)  ON DELETE RESTRICT,
    created_by_emp_id   UUID            REFERENCES employee(employee_id),   -- NULL = guest self-booked
    check_in_date       DATE            NOT NULL,
    check_out_date      DATE            NOT NULL,
    status              booking_status_enum NOT NULL DEFAULT 'Pending',
    adults              SMALLINT        NOT NULL DEFAULT 1,
    children            SMALLINT        NOT NULL DEFAULT 0,
    special_requests    TEXT,
    total_amount        NUMERIC(12,2),  -- computed at checkout
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_dates CHECK (check_out_date > check_in_date)
);

CREATE INDEX idx_booking_guest      ON room_booking(guest_id);
CREATE INDEX idx_booking_room       ON room_booking(room_id);
CREATE INDEX idx_booking_status     ON room_booking(status);
CREATE INDEX idx_booking_dates      ON room_booking(check_in_date, check_out_date);
-- Composite: availability check
CREATE INDEX idx_booking_avail      ON room_booking(room_id, status, check_in_date, check_out_date);

-- =============================================================
-- 7. ROOM CHARGE  (room-service / extras)
-- =============================================================
CREATE TABLE room_charge (
    charge_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id      UUID            NOT NULL REFERENCES room_booking(booking_id) ON DELETE CASCADE,
    description     VARCHAR(200)    NOT NULL,
    amount          NUMERIC(10,2)   NOT NULL CHECK (amount >= 0),
    charged_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    added_by_emp_id UUID            REFERENCES employee(employee_id)
);

CREATE INDEX idx_charge_booking     ON room_charge(booking_id);

-- =============================================================
-- 8. INVOICE
-- =============================================================
CREATE TYPE invoice_status_enum AS ENUM ('Draft', 'Issued', 'Paid', 'Void');

CREATE TABLE invoice (
    invoice_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id      UUID            NOT NULL UNIQUE REFERENCES room_booking(booking_id) ON DELETE RESTRICT,
    issued_by_emp   UUID            REFERENCES employee(employee_id),
    subtotal        NUMERIC(12,2)   NOT NULL DEFAULT 0,
    tax_amount      NUMERIC(12,2)   NOT NULL DEFAULT 0,
    total_amount    NUMERIC(12,2)   NOT NULL DEFAULT 0,
    status          invoice_status_enum NOT NULL DEFAULT 'Draft',
    issued_at       TIMESTAMPTZ,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invoice_booking    ON invoice(booking_id);
CREATE INDEX idx_invoice_status     ON invoice(status);

-- Invoice line items
CREATE TABLE invoice_item (
    item_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id      UUID            NOT NULL REFERENCES invoice(invoice_id) ON DELETE CASCADE,
    description     VARCHAR(200)    NOT NULL,
    quantity        SMALLINT        NOT NULL DEFAULT 1,
    unit_price      NUMERIC(10,2)   NOT NULL,
    line_total      NUMERIC(10,2)   GENERATED ALWAYS AS (quantity * unit_price) STORED
);

CREATE INDEX idx_invoice_item       ON invoice_item(invoice_id);

-- =============================================================
-- 9. PAYMENT
-- =============================================================
CREATE TYPE payment_method_enum AS ENUM ('Credit Card', 'Check', 'Cash');
CREATE TYPE payment_status_enum AS ENUM ('Pending', 'Successful', 'Failed', 'Refunded');

CREATE TABLE payment (
    payment_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id      UUID            NOT NULL REFERENCES invoice(invoice_id) ON DELETE RESTRICT,
    processed_by    UUID            REFERENCES employee(employee_id),
    amount          NUMERIC(12,2)   NOT NULL CHECK (amount > 0),
    method          payment_method_enum NOT NULL,
    status          payment_status_enum NOT NULL DEFAULT 'Pending',
    transaction_ref VARCHAR(200),   -- external card/check reference
    payment_date    TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    notes           TEXT
);

CREATE INDEX idx_payment_invoice    ON payment(invoice_id);
CREATE INDEX idx_payment_status     ON payment(status);
CREATE INDEX idx_payment_date       ON payment(payment_date);

-- =============================================================
-- 10. HOUSEKEEPING
-- =============================================================
CREATE TYPE housekeeping_status_enum AS ENUM (
    'Pending', 'In Progress', 'Cleaned', 'Inspected', 'Maintenance Required'
);

CREATE TABLE housekeeping (
    hk_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id          UUID            NOT NULL REFERENCES room(room_id) ON DELETE CASCADE,
    assigned_to      UUID            REFERENCES employee(employee_id),
    status           housekeeping_status_enum NOT NULL DEFAULT 'Pending',
    notes            TEXT,
    scheduled_date   DATE            NOT NULL DEFAULT CURRENT_DATE,
    completed_at     TIMESTAMPTZ,
    created_at       TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_hk_room            ON housekeeping(room_id);
CREATE INDEX idx_hk_assigned        ON housekeeping(assigned_to);
CREATE INDEX idx_hk_status          ON housekeeping(status);
CREATE INDEX idx_hk_date            ON housekeeping(scheduled_date);

-- =============================================================
-- 11. MAINTENANCE  (Repair Requests)
-- =============================================================
CREATE TYPE maintenance_status_enum AS ENUM (
    'Requested', 'Assigned', 'In Progress', 'Tested', 'Repaired', 'Closed'
);
CREATE TYPE maintenance_priority_enum AS ENUM ('Low', 'Medium', 'High', 'Critical');

CREATE TABLE maintenance_request (
    request_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id         UUID            NOT NULL REFERENCES room(room_id) ON DELETE CASCADE,
    reported_by     UUID            REFERENCES employee(employee_id),
    assigned_to     UUID            REFERENCES employee(employee_id),
    hk_id           UUID            REFERENCES housekeeping(hk_id),   -- optional: triggered from HK
    priority        maintenance_priority_enum NOT NULL DEFAULT 'Medium',
    status          maintenance_status_enum   NOT NULL DEFAULT 'Requested',
    description     TEXT            NOT NULL,
    resolution_notes TEXT,
    requested_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    resolved_at     TIMESTAMPTZ,
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_maint_room         ON maintenance_request(room_id);
CREATE INDEX idx_maint_status       ON maintenance_request(status);
CREATE INDEX idx_maint_assigned     ON maintenance_request(assigned_to);

-- =============================================================
-- 12. NOTIFICATION
-- =============================================================
CREATE TYPE notification_type_enum AS ENUM (
    'Booking Confirmed', 'Booking Cancelled', 'Check-In', 'Check-Out',
    'Payment Received', 'Housekeeping Alert', 'Maintenance Alert', 'General'
);
CREATE TYPE notification_channel_enum AS ENUM ('Email', 'SMS', 'In-App');

CREATE TABLE notification (
    notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id      UUID            REFERENCES room_booking(booking_id) ON DELETE SET NULL,
    guest_id        UUID            REFERENCES guest(guest_id)          ON DELETE SET NULL,
    employee_id     UUID            REFERENCES employee(employee_id)    ON DELETE SET NULL,
    type            notification_type_enum    NOT NULL,
    channel         notification_channel_enum NOT NULL DEFAULT 'Email',
    subject         VARCHAR(200),
    message         TEXT            NOT NULL,
    is_sent         BOOLEAN         NOT NULL DEFAULT FALSE,
    sent_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notif_guest        ON notification(guest_id);
CREATE INDEX idx_notif_booking      ON notification(booking_id);
CREATE INDEX idx_notif_sent         ON notification(is_sent);

-- =============================================================
-- 13. REPORT
-- =============================================================
CREATE TYPE report_type_enum AS ENUM (
    'Occupancy', 'Financial', 'Housekeeping', 'Maintenance', 'Guest Activity', 'Staff'
);

CREATE TABLE report (
    report_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    generated_by    UUID            REFERENCES employee(employee_id),
    report_type     report_type_enum NOT NULL,
    title           VARCHAR(200)    NOT NULL,
    parameters      JSONB,          -- flexible filter params (date range, room type, etc.)
    file_path       TEXT,           -- path/URL to exported PDF/CSV
    generated_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_report_type        ON report(report_type);
CREATE INDEX idx_report_date        ON report(generated_at);

-- =============================================================
-- 14. FEEDBACK
-- =============================================================
CREATE TABLE feedback (
    feedback_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    guest_id        UUID            NOT NULL REFERENCES guest(guest_id) ON DELETE CASCADE,
    booking_id      UUID            REFERENCES room_booking(booking_id) ON DELETE SET NULL,
    rating          SMALLINT        NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment         TEXT,
    submitted_at    TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_feedback_guest     ON feedback(guest_id);
CREATE INDEX idx_feedback_rating    ON feedback(rating);

-- =============================================================
-- UPDATED_AT AUTO-TRIGGER FUNCTION
-- =============================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Attach to all tables with updated_at
DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY['room','guest','employee','room_booking','invoice','housekeeping','maintenance_request']
    LOOP
        EXECUTE format('
            CREATE TRIGGER trg_%I_updated_at
            BEFORE UPDATE ON %I
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
        ', t, t);
    END LOOP;
END;
$$;

-- =============================================================
-- END OF SCHEMA
-- =============================================================
