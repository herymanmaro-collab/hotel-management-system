-- =============================================================
-- HOTEL MANAGEMENT SYSTEM — Seed Data
-- Phase 1, Instruction #2
-- Passwords are bcrypt hashes of "Password123!" for all users
-- =============================================================

-- ─────────────────────────────────────────────
-- 1. HOTEL
-- ─────────────────────────────────────────────
INSERT INTO hotel (hotel_id, name, address, phone, email) VALUES
(
    '00000000-0000-0000-0000-000000000001',
    'Grand Horizon Hotel',
    '14 Ocean Drive, Dar es Salaam, Tanzania',
    '+255 22 123 4567',
    'info@grandhorizon.co.tz'
);

-- ─────────────────────────────────────────────
-- 2. ROOMS  (4 types × 3 rooms each = 12 rooms)
-- ─────────────────────────────────────────────
INSERT INTO room (room_id, hotel_id, room_number, style, status, price_per_night, floor, capacity, description) VALUES
-- Standard
('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','101','Standard','Available', 80.00,1,2,'Cozy standard room with city view'),
('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','102','Standard','Available', 80.00,1,2,'Cozy standard room with garden view'),
('10000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','103','Standard','Occupied', 80.00,1,2,'Standard room near elevator'),
-- Deluxe
('10000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000001','201','Deluxe','Available',130.00,2,2,'Deluxe room with king bed and ocean view'),
('10000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000001','202','Deluxe','Reserved',130.00,2,2,'Deluxe room with balcony'),
('10000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000001','203','Deluxe','Dirty',   130.00,2,2,'Deluxe corner room'),
-- Family
('10000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000001','301','Family','Available',180.00,3,4,'Spacious family room, 2 queen beds'),
('10000000-0000-0000-0000-000000000008','00000000-0000-0000-0000-000000000001','302','Family','Available',180.00,3,5,'Family suite with bunk beds and living area'),
('10000000-0000-0000-0000-000000000009','00000000-0000-0000-0000-000000000001','303','Family','Under Maintenance',180.00,3,4,'Family room — AC under repair'),
-- Business Suite
('10000000-0000-0000-0000-000000000010','00000000-0000-0000-0000-000000000001','401','Business Suite','Available',280.00,4,2,'Executive suite with work desk and lounge'),
('10000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000001','402','Business Suite','Available',280.00,4,2,'Business suite with meeting corner'),
('10000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000001','403','Business Suite','Occupied',280.00,4,3,'Premium business suite with panoramic view');

-- ─────────────────────────────────────────────
-- 3. ROOM KEYS
-- ─────────────────────────────────────────────
INSERT INTO room_key (key_id, room_id, barcode, is_active) VALUES
('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','KEY-101-A',FALSE),
('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','KEY-102-A',FALSE),
('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000003','KEY-103-A',TRUE ),  -- room occupied
('20000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000004','KEY-201-A',FALSE),
('20000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000005','KEY-202-A',FALSE),
('20000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000006','KEY-203-A',FALSE),
('20000000-0000-0000-0000-000000000007','10000000-0000-0000-0000-000000000007','KEY-301-A',FALSE),
('20000000-0000-0000-0000-000000000008','10000000-0000-0000-0000-000000000008','KEY-302-A',FALSE),
('20000000-0000-0000-0000-000000000009','10000000-0000-0000-0000-000000000009','KEY-303-A',FALSE),
('20000000-0000-0000-0000-000000000010','10000000-0000-0000-0000-000000000010','KEY-401-A',FALSE),
('20000000-0000-0000-0000-000000000011','10000000-0000-0000-0000-000000000011','KEY-402-A',FALSE),
('20000000-0000-0000-0000-000000000012','10000000-0000-0000-0000-000000000012','KEY-403-A',TRUE );  -- room occupied

-- ─────────────────────────────────────────────
-- 4. EMPLOYEES  (one per role)
-- All passwords = bcrypt("Password123!")
-- ─────────────────────────────────────────────
INSERT INTO employee (employee_id, hotel_id, first_name, last_name, email, phone, position, password_hash, hired_at) VALUES
(
    '30000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000001',
    'Alice','Mwangi','alice.receptionist@grandhorizon.co.tz','+255711000001',
    'Receptionist',
    crypt('Password123!', gen_salt('bf')),
    '2022-01-15'
),
(
    '30000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000001',
    'Brian','Osei','brian.manager@grandhorizon.co.tz','+255711000002',
    'Manager',
    crypt('Password123!', gen_salt('bf')),
    '2020-06-01'
),
(
    '30000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000001',
    'Clara','Ndongo','clara.housekeeper@grandhorizon.co.tz','+255711000003',
    'Housekeeper',
    crypt('Password123!', gen_salt('bf')),
    '2023-03-10'
),
(
    '30000000-0000-0000-0000-000000000004',
    '00000000-0000-0000-0000-000000000001',
    'David','Kamau','david.admin@grandhorizon.co.tz','+255711000004',
    'Administrator',
    crypt('Password123!', gen_salt('bf')),
    '2019-11-20'
),
(
    '30000000-0000-0000-0000-000000000005',
    '00000000-0000-0000-0000-000000000001',
    'Eva','Baraka','eva.accountant@grandhorizon.co.tz','+255711000005',
    'Accountant',
    crypt('Password123!', gen_salt('bf')),
    '2021-08-05'
),
(
    '30000000-0000-0000-0000-000000000006',
    '00000000-0000-0000-0000-000000000001',
    'Frank','Juma','frank.maintenance@grandhorizon.co.tz','+255711000006',
    'Maintenance',
    crypt('Password123!', gen_salt('bf')),
    '2022-09-12'
),
(
    '30000000-0000-0000-0000-000000000007',
    '00000000-0000-0000-0000-000000000001',
    'Grace','Temu','grace.cashier@grandhorizon.co.tz','+255711000007',
    'Cashier',
    crypt('Password123!', gen_salt('bf')),
    '2023-01-02'
);

-- ─────────────────────────────────────────────
-- 5. GUESTS
-- ─────────────────────────────────────────────
INSERT INTO guest (guest_id, first_name, last_name, email, phone, address, id_type, id_number, password_hash) VALUES
(
    '40000000-0000-0000-0000-000000000001',
    'James','Kariuki','james.kariuki@email.com','+254712000001',
    'Nairobi, Kenya','Passport','KE1234567',
    crypt('Password123!', gen_salt('bf'))
),
(
    '40000000-0000-0000-0000-000000000002',
    'Sophia','Mensah','sophia.mensah@email.com','+233244000002',
    'Accra, Ghana','National ID','GH9876543',
    crypt('Password123!', gen_salt('bf'))
),
(
    '40000000-0000-0000-0000-000000000003',
    'Liam','Nkosi','liam.nkosi@email.com','+27821000003',
    'Cape Town, South Africa','Passport','ZA5551234',
    crypt('Password123!', gen_salt('bf'))
),
(
    '40000000-0000-0000-0000-000000000004',
    'Amina','Hassan','amina.hassan@email.com','+255766000004',
    'Zanzibar, Tanzania','National ID','TZ2223344',
    crypt('Password123!', gen_salt('bf'))
),
(
    '40000000-0000-0000-0000-000000000005',
    'Carlos','Diop','carlos.diop@email.com','+221771000005',
    'Dakar, Senegal','Passport','SN7778899',
    crypt('Password123!', gen_salt('bf'))
);

-- ─────────────────────────────────────────────
-- 6. SAMPLE BOOKINGS
-- ─────────────────────────────────────────────
INSERT INTO room_booking
    (booking_id, guest_id, room_id, created_by_emp_id, check_in_date, check_out_date, status, adults, children, special_requests)
VALUES
-- Active check-in: James in room 103
(
    '50000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000003',
    '30000000-0000-0000-0000-000000000001',
    CURRENT_DATE - INTERVAL '1 day',
    CURRENT_DATE + INTERVAL '2 days',
    'Checked-In', 1, 0, 'Late check-in requested'
),
-- Reserved: Sophia in room 202
(
    '50000000-0000-0000-0000-000000000002',
    '40000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000005',
    NULL,
    CURRENT_DATE + INTERVAL '3 days',
    CURRENT_DATE + INTERVAL '6 days',
    'Confirmed', 2, 0, NULL
),
-- Active check-in: Carlos in room 403
(
    '50000000-0000-0000-0000-000000000003',
    '40000000-0000-0000-0000-000000000005',
    '10000000-0000-0000-0000-000000000012',
    '30000000-0000-0000-0000-000000000001',
    CURRENT_DATE - INTERVAL '2 days',
    CURRENT_DATE + INTERVAL '1 day',
    'Checked-In', 1, 0, 'Non-smoking floor'
),
-- Past checkout: Amina, room 201
(
    '50000000-0000-0000-0000-000000000004',
    '40000000-0000-0000-0000-000000000004',
    '10000000-0000-0000-0000-000000000004',
    NULL,
    CURRENT_DATE - INTERVAL '5 days',
    CURRENT_DATE - INTERVAL '2 days',
    'Checked-Out', 2, 1, 'Extra towels'
),
-- Cancelled: Liam
(
    '50000000-0000-0000-0000-000000000005',
    '40000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000007',
    NULL,
    CURRENT_DATE + INTERVAL '10 days',
    CURRENT_DATE + INTERVAL '13 days',
    'Cancelled', 2, 2, NULL
);

-- ─────────────────────────────────────────────
-- 7. ROOM CHARGES (for active bookings)
-- ─────────────────────────────────────────────
INSERT INTO room_charge (booking_id, description, amount, added_by_emp_id) VALUES
('50000000-0000-0000-0000-000000000001','In-room dining — Breakfast', 18.00,'30000000-0000-0000-0000-000000000001'),
('50000000-0000-0000-0000-000000000001','Mini-bar consumption',       12.50,'30000000-0000-0000-0000-000000000001'),
('50000000-0000-0000-0000-000000000003','Airport transfer',           35.00,'30000000-0000-0000-0000-000000000001'),
('50000000-0000-0000-0000-000000000003','Laundry service',            22.00,'30000000-0000-0000-0000-000000000001');

-- ─────────────────────────────────────────────
-- 8. INVOICE + INVOICE ITEMS (for checked-out booking)
-- ─────────────────────────────────────────────
INSERT INTO invoice (invoice_id, booking_id, issued_by_emp, subtotal, tax_amount, total_amount, status, issued_at) VALUES
(
    '60000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000004',
    '30000000-0000-0000-0000-000000000005',
    390.00, 46.80, 436.80,
    'Paid',
    NOW() - INTERVAL '2 days'
);

INSERT INTO invoice_item (invoice_id, description, quantity, unit_price) VALUES
('60000000-0000-0000-0000-000000000001','Room 201 — Deluxe (3 nights @ $130)',3,130.00),
('60000000-0000-0000-0000-000000000001','Extra towels & amenities',           1, 15.00),
('60000000-0000-0000-0000-000000000001','Room service — Dinner',              1, 25.00);

-- ─────────────────────────────────────────────
-- 9. PAYMENT
-- ─────────────────────────────────────────────
INSERT INTO payment (invoice_id, processed_by, amount, method, status, transaction_ref) VALUES
(
    '60000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000005',
    436.80,
    'Credit Card',
    'Successful',
    'TXN-2024-CC-00443'
);

-- ─────────────────────────────────────────────
-- 10. HOUSEKEEPING RECORDS
-- ─────────────────────────────────────────────
INSERT INTO housekeeping (room_id, assigned_to, status, notes, scheduled_date) VALUES
('10000000-0000-0000-0000-000000000006','30000000-0000-0000-0000-000000000003','Pending',    'Post-checkout clean required',        CURRENT_DATE),
('10000000-0000-0000-0000-000000000004','30000000-0000-0000-0000-000000000003','Inspected',  'Cleaned after Amina checkout',        CURRENT_DATE - INTERVAL '2 days'),
('10000000-0000-0000-0000-000000000009','30000000-0000-0000-0000-000000000003','Maintenance Required','AC not working, repair needed',CURRENT_DATE - INTERVAL '1 day');

-- ─────────────────────────────────────────────
-- 11. MAINTENANCE REQUEST
-- ─────────────────────────────────────────────
INSERT INTO maintenance_request (room_id, reported_by, assigned_to, priority, status, description) VALUES
(
    '10000000-0000-0000-0000-000000000009',
    '30000000-0000-0000-0000-000000000003',
    '30000000-0000-0000-0000-000000000006',
    'High',
    'In Progress',
    'Air conditioning unit malfunction — compressor not responding'
);

-- ─────────────────────────────────────────────
-- 12. NOTIFICATIONS
-- ─────────────────────────────────────────────
INSERT INTO notification (booking_id, guest_id, type, channel, subject, message, is_sent, sent_at) VALUES
(
    '50000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000001',
    'Booking Confirmed','Email',
    'Your booking is confirmed — Grand Horizon Hotel',
    'Dear James, your booking for Room 103 (Standard) from check-in to check-out is confirmed. We look forward to welcoming you!',
    TRUE, NOW() - INTERVAL '1 day'
),
(
    '50000000-0000-0000-0000-000000000005',
    '40000000-0000-0000-0000-000000000003',
    'Booking Cancelled','Email',
    'Your booking has been cancelled — Grand Horizon Hotel',
    'Dear Liam, your booking for Room 301 has been cancelled as requested. We hope to host you in the future.',
    TRUE, NOW() - INTERVAL '3 days'
),
(
    '50000000-0000-0000-0000-000000000003',
    '40000000-0000-0000-0000-000000000005',
    'Payment Received','Email',
    'Payment confirmation — Grand Horizon Hotel',
    'Dear Carlos, we have received your payment of $436.80. Thank you for staying with us!',
    FALSE, NULL
);

-- ─────────────────────────────────────────────
-- 13. FEEDBACK
-- ─────────────────────────────────────────────
INSERT INTO feedback (guest_id, booking_id, rating, comment) VALUES
(
    '40000000-0000-0000-0000-000000000004',
    '50000000-0000-0000-0000-000000000004',
    5,
    'Excellent stay! The room was spotless and staff were incredibly helpful. Will definitely return.'
),
(
    '40000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000001',
    4,
    'Great location and comfortable room. Breakfast service was a bit slow but overall a lovely experience.'
);

-- =============================================================
-- END OF SEED DATA
-- =============================================================
