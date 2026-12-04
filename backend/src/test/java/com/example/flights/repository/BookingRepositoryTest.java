package com.example.flights.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.flights.enums.AircraftType;
import com.example.flights.enums.TripType;
import com.example.flights.model.Booking;
import com.example.flights.model.Flight;
import com.example.flights.model.Passenger;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.dao.DataIntegrityViolationException;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class BookingRepositoryTest {

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private FlightRepository flightRepository;

    @Autowired
    private PassengerRepository passengerRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    void shouldQueryBookingsAndVerifyRelationChecks() {
        Flight flight = flightRepository.saveAndFlush(Flight.builder()
                .flightNumber("LO777")
                .origin("WAW")
                .destination("FRA")
                .departureTime(LocalDateTime.now().plusDays(5))
                .durationMinutes(115)
                .tripType(TripType.ROUND_TRIP)
                .returnDepartureTime(LocalDateTime.now().plusDays(8))
                .aircraftType(AircraftType.AIRBUS_A320)
                .build());

        Passenger passenger = passengerRepository.saveAndFlush(Passenger.builder()
                .firstName("Ewa")
                .lastName("Wisniewska")
                .email("ewa.wisniewska@example.com")
                .phoneNumber("+48600333444")
                .build());

        Booking firstBooking = bookingRepository.saveAndFlush(Booking.builder()
                .bookingNumber("BK-7701")
                .flight(flight)
                .passenger(passenger)
                .seatNumber("3A")
                .firstName(passenger.getFirstName())
                .lastName(passenger.getLastName())
                .email(passenger.getEmail())
                .phoneNumber(passenger.getPhoneNumber())
                .build());

        Booking secondBooking = bookingRepository.saveAndFlush(Booking.builder()
                .bookingNumber("BK-7702")
                .flight(flight)
                .passenger(passenger)
                .seatNumber("3B")
                .firstName(passenger.getFirstName())
                .lastName(passenger.getLastName())
                .email(passenger.getEmail())
                .phoneNumber(passenger.getPhoneNumber())
                .build());

        assertThat(bookingRepository.findByBookingNumber("BK-7701")).isPresent();
        assertThat(bookingRepository.existsByBookingNumber("BK-7701")).isTrue();
        assertThat(bookingRepository.existsByFlightId(flight.getId())).isTrue();
        assertThat(bookingRepository.existsByPassengerId(passenger.getId())).isTrue();
        assertThat(bookingRepository.existsByFlightIdAndSeatNumberIgnoreCase(flight.getId(), "3a")).isTrue();
        assertThat(bookingRepository.existsByFlightIdAndSeatNumberIgnoreCaseAndIdNot(
                flight.getId(), "3A", firstBooking.getId())).isFalse();
        assertThat(bookingRepository.existsByFlightIdAndSeatNumberIgnoreCaseAndIdNot(
                flight.getId(), "3A", secondBooking.getId())).isTrue();
        assertThat(bookingRepository.findByFlightId(flight.getId())).hasSize(2);
        assertThat(bookingRepository.findByPassengerId(passenger.getId())).hasSize(2);
    }

    @Test
    void shouldRejectDuplicateSeatOnSameFlight() {
        Flight flight = flightRepository.saveAndFlush(Flight.builder()
                .flightNumber("LO888")
                .origin("WAW")
                .destination("MAD")
                .departureTime(LocalDateTime.now().plusDays(6))
                .durationMinutes(210)
                .tripType(TripType.ONE_WAY)
                .aircraftType(AircraftType.BOEING_737_800)
                .build());

        Passenger passenger = passengerRepository.saveAndFlush(Passenger.builder()
                .firstName("Tomasz")
                .lastName("Zielinski")
                .email("tomasz.zielinski@example.com")
                .phoneNumber("+48600555666")
                .build());

        bookingRepository.saveAndFlush(Booking.builder()
                .bookingNumber("BK-8801")
                .flight(flight)
                .passenger(passenger)
                .seatNumber("10C")
                .firstName(passenger.getFirstName())
                .lastName(passenger.getLastName())
                .email(passenger.getEmail())
                .phoneNumber(passenger.getPhoneNumber())
                .build());

        Booking duplicateSeatBooking = Booking.builder()
                .bookingNumber("BK-8802")
                .flight(flight)
                .passenger(passenger)
                .seatNumber("10C")
                .firstName(passenger.getFirstName())
                .lastName(passenger.getLastName())
                .email(passenger.getEmail())
                .phoneNumber(passenger.getPhoneNumber())
                .build();

        assertThatThrownBy(() -> {
            bookingRepository.saveAndFlush(duplicateSeatBooking);
            entityManager.flush();
        }).isInstanceOf(DataIntegrityViolationException.class);
    }
}