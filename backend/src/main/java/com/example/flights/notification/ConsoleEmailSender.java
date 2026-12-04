package com.example.flights.notification;


import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import com.example.flights.model.Booking;
import com.example.flights.model.Flight;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class ConsoleEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(ConsoleEmailSender.class);
    private static final DateTimeFormatter FORMATTER =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    @Override
    public void sendBookingConfirmation(Booking booking) {
        logBookingEmail("POTWIERDZENIE REZERWACJI", booking);
    }

    @Override
    public void sendBookingUpdate(Booking booking) {
        logBookingEmail("AKTUALIZACJA REZERWACJI", booking);
    }

    @Override
    public void sendBookingCancellation(Booking booking) {
        logBookingEmail("ANULOWANIE REZERWACJI", booking);
    }

    private void logBookingEmail(String title, Booking booking) {
        Flight flight = booking.getFlight();
        String departureFormatted = formatDeparture(flight != null ? flight.getDepartureTime() : null);
        String flightNumber = flight != null ? flight.getFlightNumber() : "";
        String route = (flight != null && flight.getOrigin() != null && flight.getDestination() != null)
                ? flight.getOrigin() + " -> " + flight.getDestination()
                : "";

        String body = """
                ============================================================
                [EMAIL SENDER -> CONSOLE] %s
                Do: %s (%s %s)
                Temat: %s - rezerwacja %s (lot %s)
                ------------------------------------------------------------
                Numer rezerwacji : %s
                Numer lotu       : %s%s
                Data wylotu      : %s
                Miejsce          : %s
                ============================================================
                """.formatted(
                title,
                safe(booking.getEmail()),
                safe(booking.getFirstName()),
                safe(booking.getLastName()),
                title,
                safe(booking.getBookingNumber()),
                safe(flightNumber),
                safe(booking.getBookingNumber()),
                safe(flightNumber),
                route.isBlank() ? "" : " (" + route + ")",
                departureFormatted,
                safe(booking.getSeatNumber())
        );

        log.info("\n{}", body);
    }

    private String formatDeparture(LocalDateTime departureTime) {
        return departureTime != null ? departureTime.format(FORMATTER) : "brak danych";
    }

    private String safe(String value) {
        return value != null ? value : "";
    }
}