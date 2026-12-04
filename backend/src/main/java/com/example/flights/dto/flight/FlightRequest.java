package com.example.flights.dto.flight;

import com.example.flights.enums.AircraftType;
import com.example.flights.enums.TripType;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;

public record FlightRequest(
        @NotBlank(message = "Flight number is required")
        @Size(max = 20, message = "Flight number must be at most 20 characters")
        String flightNumber,

        @NotBlank(message = "Origin is required")
        @Size(max = 100, message = "Origin must be at most 100 characters")
        String origin,

        @NotBlank(message = "Destination is required")
        @Size(max = 100, message = "Destination must be at most 100 characters")
        String destination,

        @NotNull(message = "Departure time is required")
        @Future(message = "Departure time must be in the future")
        LocalDateTime departureTime,

        @Positive(message = "Duration must be greater than 0")
        int durationMinutes,

        @NotNull(message = "Trip type is required")
        TripType tripType,

        LocalDateTime returnDepartureTime,

        @NotNull(message = "Aircraft type is required")
        AircraftType aircraftType
) {
}