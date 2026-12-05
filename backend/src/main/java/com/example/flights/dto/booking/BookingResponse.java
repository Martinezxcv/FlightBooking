package com.example.flights.dto.booking;

import java.time.LocalDateTime;

public record BookingResponse(
        String bookingNumber,
        String flightNumber,
        String origin,
        String destination,
        LocalDateTime departureTime,
        LocalDateTime arrivalTime,
        Integer durationMinutes,
        String seatNumber,
        String firstName,
        String lastName,
        String email,
        String phoneNumber
) {
}