package com.example.flights.dto.booking;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BookingCreateRequest(
        @NotBlank(message = "Flight number is required")
        @Size(max = 20, message = "Flight number must be at most 20 characters")
        String flightNumber,

        @NotBlank(message = "Seat number is required")
        @Size(max = 10, message = "Seat number must be at most 10 characters")
        String seatNumber,

        @NotBlank(message = "First name is required")
        @Size(max = 100, message = "First name must be at most 100 characters")
        String firstName,

        @NotBlank(message = "Last name is required")
        @Size(max = 100, message = "Last name must be at most 100 characters")
        String lastName,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Size(max = 150, message = "Email must be at most 150 characters")
        String email,

        @NotBlank(message = "Phone number is required")
        @Size(max = 30, message = "Phone number must be at most 30 characters")
        String phoneNumber
) {
}