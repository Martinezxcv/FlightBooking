package com.example.flights.dto.flight;

import com.example.flights.enums.AircraftType;
import com.example.flights.enums.TripType;
import java.time.LocalDateTime;
import java.util.List;

public record FlightResponse(
        String flightNumber,
        String origin,
        String destination,
        LocalDateTime departureTime,
        LocalDateTime arrivalTime,
        int durationMinutes,
        TripType tripType,
        LocalDateTime returnDepartureTime,
        LocalDateTime returnArrivalTime,
        AircraftType aircraftType,
        boolean departed,
        List<String> availableSeats
) {}