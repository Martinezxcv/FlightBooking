package com.example.flights.dto.passenger;

public record PassengerResponse(
        String firstName,
        String lastName,
        String email,
        String phoneNumber
) {
}