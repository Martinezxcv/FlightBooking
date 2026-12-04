package com.example.flights.service;

import com.example.flights.model.Booking;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class EmailNotificationService {

    public void sendBookingConfirmation(Booking booking) {
        log.info(
                "Simulated email [CONFIRMATION] -> to: {}, booking: {}, flight: {}, seat: {}",
                booking.getEmail(),
                booking.getBookingNumber(),
                booking.getFlight().getFlightNumber(),
                booking.getSeatNumber()
        );
    }

    public void sendBookingUpdate(Booking booking) {
        log.info(
                "Simulated email [UPDATE] -> to: {}, booking: {}, flight: {}, new seat: {}",
                booking.getEmail(),
                booking.getBookingNumber(),
                booking.getFlight().getFlightNumber(),
                booking.getSeatNumber()
        );
    }

    public void sendBookingCancellation(Booking booking) {
        log.info(
                "Simulated email [CANCELLATION] -> to: {}, booking: {}, flight: {}, seat: {}",
                booking.getEmail(),
                booking.getBookingNumber(),
                booking.getFlight().getFlightNumber(),
                booking.getSeatNumber()
        );
    }
}