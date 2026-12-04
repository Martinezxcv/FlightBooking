-- 1. Flights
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
      ('LO101', 'WAW', 'LHR', '2026-12-20 08:30:00', 165, 'ROUND_TRIP', '2026-12-27 18:00:00', 'BOEING_737_800'),
      ('LO204', 'WAW', 'AMS', '2026-12-22 12:15:00', 130, 'ONE_WAY', NULL, 'AIRBUS_A320'),
      ('LO099', 'WAW', 'BER', '2026-11-10 07:00:00', 85, 'ONE_WAY', NULL, 'EMBRAER_E195');

-- 2. Passengers
INSERT INTO passengers (
    first_name,
    last_name,
    email,
    phone_number
) VALUES
      ('Jan', 'Kowalski', 'jan.kowalski@example.com', '+48500111222'),
      ('Anna', 'Nowak', 'anna.nowak@example.com', '+48500333444'),
      ('Piotr', 'Zielinski', 'piotr.zielinski@example.com', '+48500555666');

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
          (SELECT id FROM flights WHERE flight_number = 'LO204'),
          (SELECT id FROM passengers WHERE email = 'piotr.zielinski@example.com'),
          '4C',
          'Piotr',
          'Zielinski',
          'piotr.zielinski@example.com',
          '+48500555666'
      ),
      (
          'BK-1004',
          (SELECT id FROM flights WHERE flight_number = 'LO099'),
          (SELECT id FROM passengers WHERE email = 'jan.kowalski@example.com'),
          '2A',
          'Jan',
          'Kowalski',
          'jan.kowalski@example.com',
          '+48500111222'
      );