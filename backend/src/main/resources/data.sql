-- 1. Flights (20 lotów z datami względem bieżącego dnia w H2)
INSERT INTO flights (
    flight_number,
    origin,
    destination,
    departure_time,
    duration_minutes,
    trip_type,
    return_departure_time,
    aircraft_type
) VALUES
      ('LO101', 'WAW', 'LHR', DATEADD('DAY', 1, DATEADD('HOUR', 8, CAST(CURRENT_DATE AS TIMESTAMP))), 165, 'ROUND_TRIP', DATEADD('DAY', 8, DATEADD('HOUR', 18, CAST(CURRENT_DATE AS TIMESTAMP))), 'BOEING_737_800'),
      ('LO102', 'WAW', 'LHR', DATEADD('DAY', 1, DATEADD('HOUR', 16, CAST(CURRENT_DATE AS TIMESTAMP))), 170, 'ONE_WAY', NULL, 'AIRBUS_A320'),
      ('LO103', 'LHR', 'WAW', DATEADD('DAY', 1, DATEADD('HOUR', 12, CAST(CURRENT_DATE AS TIMESTAMP))), 160, 'ONE_WAY', NULL, 'BOEING_737_800'),
      ('LO201', 'WAW', 'AMS', DATEADD('DAY', 2, DATEADD('HOUR', 7, CAST(CURRENT_DATE AS TIMESTAMP))), 130, 'ONE_WAY', NULL, 'AIRBUS_A320'),
      ('LO202', 'WAW', 'AMS', DATEADD('DAY', 2, DATEADD('HOUR', 15, CAST(CURRENT_DATE AS TIMESTAMP))), 135, 'ROUND_TRIP', DATEADD('DAY', 6, DATEADD('HOUR', 19, CAST(CURRENT_DATE AS TIMESTAMP))), 'EMBRAER_E195'),
      ('LO203', 'AMS', 'WAW', DATEADD('DAY', 2, DATEADD('HOUR', 11, CAST(CURRENT_DATE AS TIMESTAMP))), 125, 'ONE_WAY', NULL, 'AIRBUS_A320'),
      ('LO301', 'WAW', 'BER', DATEADD('DAY', 3, DATEADD('HOUR', 9, CAST(CURRENT_DATE AS TIMESTAMP))), 85, 'ONE_WAY', NULL, 'EMBRAER_E195'),
      ('LO302', 'BER', 'WAW', DATEADD('DAY', 3, DATEADD('HOUR', 14, CAST(CURRENT_DATE AS TIMESTAMP))), 85, 'ONE_WAY', NULL, 'EMBRAER_E195'),
      ('LO303', 'GDN', 'CPH', DATEADD('DAY', 3, DATEADD('HOUR', 10, CAST(CURRENT_DATE AS TIMESTAMP))), 95, 'ROUND_TRIP', DATEADD('DAY', 7, DATEADD('HOUR', 16, CAST(CURRENT_DATE AS TIMESTAMP))), 'EMBRAER_E195'),
      ('LO401', 'KRK', 'FCO', DATEADD('DAY', 4, DATEADD('HOUR', 6, CAST(CURRENT_DATE AS TIMESTAMP))), 145, 'ONE_WAY', NULL, 'BOEING_737_800'),
      ('LO402', 'FCO', 'KRK', DATEADD('DAY', 4, DATEADD('HOUR', 13, CAST(CURRENT_DATE AS TIMESTAMP))), 140, 'ONE_WAY', NULL, 'BOEING_737_800'),
      ('LO403', 'WAW', 'FCO', DATEADD('DAY', 5, DATEADD('HOUR', 8, CAST(CURRENT_DATE AS TIMESTAMP))), 150, 'ROUND_TRIP', DATEADD('DAY', 10, DATEADD('HOUR', 17, CAST(CURRENT_DATE AS TIMESTAMP))), 'AIRBUS_A320'),
      ('LO501', 'WAW', 'CDG', DATEADD('DAY', 5, DATEADD('HOUR', 14, CAST(CURRENT_DATE AS TIMESTAMP))), 155, 'ONE_WAY', NULL, 'AIRBUS_A320'),
      ('LO502', 'CDG', 'WAW', DATEADD('DAY', 6, DATEADD('HOUR', 10, CAST(CURRENT_DATE AS TIMESTAMP))), 150, 'ONE_WAY', NULL, 'AIRBUS_A320'),
      ('LO601', 'KTW', 'FRA', DATEADD('DAY', 7, DATEADD('HOUR', 7, CAST(CURRENT_DATE AS TIMESTAMP))), 105, 'ROUND_TRIP', DATEADD('DAY', 11, DATEADD('HOUR', 18, CAST(CURRENT_DATE AS TIMESTAMP))), 'EMBRAER_E195'),
      ('LO602', 'FRA', 'KTW', DATEADD('DAY', 7, DATEADD('HOUR', 12, CAST(CURRENT_DATE AS TIMESTAMP))), 100, 'ONE_WAY', NULL, 'EMBRAER_E195'),
      ('LO701', 'WAW', 'MAD', DATEADD('DAY', 9, DATEADD('HOUR', 9, CAST(CURRENT_DATE AS TIMESTAMP))), 215, 'ROUND_TRIP', DATEADD('DAY', 14, DATEADD('HOUR', 15, CAST(CURRENT_DATE AS TIMESTAMP))), 'BOEING_737_800'),
      ('LO702', 'WAW', 'BCN', DATEADD('DAY', 10, DATEADD('HOUR', 13, CAST(CURRENT_DATE AS TIMESTAMP))), 195, 'ONE_WAY', NULL, 'AIRBUS_A320'),
      ('LO098', 'WAW', 'PRG', DATEADD('DAY', -1, DATEADD('HOUR', 8, CAST(CURRENT_DATE AS TIMESTAMP))), 75, 'ONE_WAY', NULL, 'EMBRAER_E195'),
      ('LO099', 'WAW', 'BER', DATEADD('DAY', -2, DATEADD('HOUR', 7, CAST(CURRENT_DATE AS TIMESTAMP))), 85, 'ONE_WAY', NULL, 'EMBRAER_E195');

-- 2. Passengers
INSERT INTO passengers (
    first_name,
    last_name,
    email,
    phone_number
) VALUES
      ('Jan', 'Kowalski', 'jan.kowalski@example.com', '+48500111222'),
      ('Anna', 'Nowak', 'anna.nowak@example.com', '+48500333444'),
      ('Piotr', 'Zielinski', 'piotr.zielinski@example.com', '+48500555666'),
      ('Katarzyna', 'Wojcik', 'katarzyna.wojcik@example.com', '+48500777888'),
      ('Marek', 'Kaminski', 'marek.kaminski@example.com', '+48500999000'),
      ('Ewa', 'Lewandowska', 'ewa.lewandowska@example.com', '+48600112233');

-- 3. Bookings
INSERT INTO bookings (
    booking_number,
    flight_id,
    passenger_id,
    seat_number,
    first_name,
    last_name,
    email,
    phone_number
) VALUES
      (
          'BK-1001',
          (SELECT id FROM flights WHERE flight_number = 'LO101'),
          (SELECT id FROM passengers WHERE email = 'jan.kowalski@example.com'),
          '1A',
          'Jan',
          'Kowalski',
          'jan.kowalski@example.com',
          '+48500111222'
      ),
      (
          'BK-1002',
          (SELECT id FROM flights WHERE flight_number = 'LO101'),
          (SELECT id FROM passengers WHERE email = 'anna.nowak@example.com'),
          '1B',
          'Anna',
          'Nowak',
          'anna.nowak@example.com',
          '+48500333444'
      ),
      (
          'BK-1003',
          (SELECT id FROM flights WHERE flight_number = 'LO201'),
          (SELECT id FROM passengers WHERE email = 'piotr.zielinski@example.com'),
          '4C',
          'Piotr',
          'Zielinski',
          'piotr.zielinski@example.com',
          '+48500555666'
      ),
      (
          'BK-1004',
          (SELECT id FROM flights WHERE flight_number = 'LO102'),
          (SELECT id FROM passengers WHERE email = 'katarzyna.wojcik@example.com'),
          '3A',
          'Katarzyna',
          'Wojcik',
          'katarzyna.wojcik@example.com',
          '+48500777888'
      ),
      (
          'BK-1005',
          (SELECT id FROM flights WHERE flight_number = 'LO301'),
          (SELECT id FROM passengers WHERE email = 'marek.kaminski@example.com'),
          '2B',
          'Marek',
          'Kaminski',
          'marek.kaminski@example.com',
          '+48500999000'
      ),
      (
          'BK-1006',
          (SELECT id FROM flights WHERE flight_number = 'LO401'),
          (SELECT id FROM passengers WHERE email = 'ewa.lewandowska@example.com'),
          '5D',
          'Ewa',
          'Lewandowska',
          'ewa.lewandowska@example.com',
          '+48600112233'
      ),
      (
          'BK-1007',
          (SELECT id FROM flights WHERE flight_number = 'LO099'),
          (SELECT id FROM passengers WHERE email = 'jan.kowalski@example.com'),
          '2A',
          'Jan',
          'Kowalski',
          'jan.kowalski@example.com',
          '+48500111222'
      );