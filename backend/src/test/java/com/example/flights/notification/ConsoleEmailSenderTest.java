package com.example.flights.notification;

import static org.assertj.core.api.Assertions.assertThat;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import java.time.LocalDateTime;
import java.util.List;

import com.example.flights.model.Booking;
import com.example.flights.model.Flight;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;

class ConsoleEmailSenderTest {

    private ConsoleEmailSender emailSender;
    private ListAppender<ILoggingEvent> logAppender;
    private Logger consoleSenderLogger;

    @BeforeEach
    void setUp() {
        emailSender = new ConsoleEmailSender();
        consoleSenderLogger = (Logger) LoggerFactory.getLogger(ConsoleEmailSender.class);
        logAppender = new ListAppender<>();
        logAppender.start();
        consoleSenderLogger.addAppender(logAppender);
    }

    @AfterEach
    void tearDown() {
        consoleSenderLogger.detachAppender(logAppender);
        logAppender.stop();
    }

    @Test
    void shouldLogConfirmationEmailWithBookingFlightAndDepartureData() {
        Booking booking = sampleBooking("BK-1001", "LO3901", "12A", LocalDateTime.of(2027, 5, 10, 14, 30));

        emailSender.sendBookingConfirmation(booking);

        String message = lastLogMessage();
        assertThat(message)
                .contains("POTWIERDZENIE REZERWACJI")
                .contains("jan.kowalski@example.com")
                .contains("BK-1001")
                .contains("LO3901")
                .contains("2027-05-10 14:30")
                .contains("12A");
    }

    @Test
    void shouldLogUpdateEmailWithBookingFlightAndDepartureData() {
        Booking booking = sampleBooking("BK-1002", "LO3902", "14C", LocalDateTime.of(2027, 6, 1, 8, 15));

        emailSender.sendBookingUpdate(booking);

        String message = lastLogMessage();
        assertThat(message)
                .contains("AKTUALIZACJA REZERWACJI")
                .contains("jan.kowalski@example.com")
                .contains("BK-1002")
                .contains("LO3902")
                .contains("2027-06-01 08:15")
                .contains("14C");
    }

    @Test
    void shouldLogCancellationEmailWithBookingFlightAndDepartureData() {
        Booking booking = sampleBooking("BK-1003", "LO3903", "7F", LocalDateTime.of(2027, 7, 20, 19, 45));

        emailSender.sendBookingCancellation(booking);

        String message = lastLogMessage();
        assertThat(message)
                .contains("ANULOWANIE REZERWACJI")
                .contains("jan.kowalski@example.com")
                .contains("BK-1003")
                .contains("LO3903")
                .contains("2027-07-20 19:45")
                .contains("7F");
    }

    @Test
    void shouldHandleMissingDepartureTimeGracefully() {
        Booking booking = sampleBooking("BK-1004", "LO3904", "3B", null);

        emailSender.sendBookingConfirmation(booking);

        String message = lastLogMessage();
        assertThat(message)
                .contains("BK-1004")
                .contains("LO3904")
                .contains("brak danych");
    }

    private String lastLogMessage() {
        List<ILoggingEvent> logs = logAppender.list;
        assertThat(logs).isNotEmpty();
        return logs.get(logs.size() - 1).getFormattedMessage();
    }

    private Booking sampleBooking(
            String bookingNumber,
            String flightNumber,
            String seatNumber,
            LocalDateTime departureTime
    ) {
        Flight flight = new Flight() {};
        flight.setFlightNumber(flightNumber);
        flight.setOrigin("WAW");
        flight.setDestination("LHR");
        flight.setDepartureTime(departureTime);

        Booking booking = new Booking() {};
        booking.setBookingNumber(bookingNumber);
        booking.setFlight(flight);
        booking.setSeatNumber(seatNumber);
        booking.setFirstName("Jan");
        booking.setLastName("Kowalski");
        booking.setEmail("jan.kowalski@example.com");
        booking.setPhoneNumber("+48500111222");
        return booking;
    }
}