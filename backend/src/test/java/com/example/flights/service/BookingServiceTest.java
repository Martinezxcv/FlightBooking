package com.example.flights.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.flights.dto.booking.BookingCreateRequest;
import com.example.flights.dto.booking.BookingResponse;
import com.example.flights.dto.booking.BookingUpdateRequest;
import com.example.flights.enums.AircraftType;
import com.example.flights.enums.TripType;
import com.example.flights.exception.ConflictException;
import com.example.flights.exception.InvalidBookingException;
import com.example.flights.model.Booking;
import com.example.flights.model.Flight;
import com.example.flights.model.Passenger;
import com.example.flights.notification.EmailSender;
import com.example.flights.repository.BookingRepository;
import java.time.LocalDateTime;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private FlightService flightService;

    @Mock
    private PassengerService passengerService;

    @Mock
    private EmailSender emailNotificationService;

    @InjectMocks
    private BookingService bookingService;

    @Test
    void shouldCreateBookingAndSendConfirmationEmail() {
        Flight flight = Flight.builder()
                .id(1L)
                .flightNumber("LO101")
                .origin("WAW")
                .destination("LHR")
                .departureTime(LocalDateTime.now().plusDays(4))
                .durationMinutes(165)
                .tripType(TripType.ONE_WAY)
                .aircraftType(AircraftType.BOEING_737_800)
                .build();

        Passenger passenger = Passenger.builder()
                .id(2L)
                .firstName("Jan")
                .lastName("Kowalski")
                .email("jan.kowalski@example.com")
                .phoneNumber("+48500111222")
                .build();

        BookingCreateRequest request = new BookingCreateRequest(
                "LO101",
                "12a",
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500111222"
        );

        when(flightService.getFlightOrThrow("LO101")).thenReturn(flight);
        when(bookingRepository.existsByFlightIdAndSeatNumberIgnoreCase(1L, "12A")).thenReturn(false);
        when(passengerService.findOrCreateFromBooking(
                "Jan", "Kowalski", "jan.kowalski@example.com", "+48500111222"))
                .thenReturn(passenger);
        when(bookingRepository.existsByBookingNumber(any())).thenReturn(false);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        BookingResponse response = bookingService.create(request);

        assertThat(response.bookingNumber()).startsWith("BK-");
        assertThat(response.flightNumber()).isEqualTo("LO101");
        assertThat(response.seatNumber()).isEqualTo("12A");
        verify(emailNotificationService).sendBookingConfirmation(any(Booking.class));
    }

    @Test
    void shouldRejectInvalidSeatForAircraft() {
        Flight flight = Flight.builder()
                .id(1L)
                .flightNumber("LO555")
                .departureTime(LocalDateTime.now().plusDays(2))
                .aircraftType(AircraftType.EMBRAER_E195)
                .build();

        BookingCreateRequest request = new BookingCreateRequest(
                "LO555",
                "10F",
                "Anna",
                "Nowak",
                "anna.nowak@example.com",
                "+48500333444"
        );

        when(flightService.getFlightOrThrow("LO555")).thenReturn(flight);

        assertThatThrownBy(() -> bookingService.create(request))
                .isInstanceOf(InvalidBookingException.class);

        verify(bookingRepository, never()).save(any());
        verify(emailNotificationService, never()).sendBookingConfirmation(any());
    }

    @Test
    void shouldRejectAlreadyTakenSeatOnFlight() {
        Flight flight = Flight.builder()
                .id(1L)
                .flightNumber("LO101")
                .departureTime(LocalDateTime.now().plusDays(2))
                .aircraftType(AircraftType.BOEING_737_800)
                .build();

        BookingCreateRequest request = new BookingCreateRequest(
                "LO101",
                "1A",
                "Anna",
                "Nowak",
                "anna.nowak@example.com",
                "+48500333444"
        );

        when(flightService.getFlightOrThrow("LO101")).thenReturn(flight);
        when(bookingRepository.existsByFlightIdAndSeatNumberIgnoreCase(1L, "1A")).thenReturn(true);

        assertThatThrownBy(() -> bookingService.create(request))
                .isInstanceOf(ConflictException.class);

        verify(bookingRepository, never()).save(any());
        verify(emailNotificationService, never()).sendBookingConfirmation(any());
    }

    @Test
    void shouldRejectBookingForDepartedFlight() {
        Flight departedFlight = Flight.builder()
                .id(1L)
                .flightNumber("LO099")
                .departureTime(LocalDateTime.now().minusHours(3))
                .aircraftType(AircraftType.EMBRAER_E195)
                .build();

        BookingCreateRequest request = new BookingCreateRequest(
                "LO099",
                "2A",
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500111222"
        );

        when(flightService.getFlightOrThrow("LO099")).thenReturn(departedFlight);

        assertThatThrownBy(() -> bookingService.create(request))
                .isInstanceOf(ConflictException.class);

        verify(bookingRepository, never()).save(any());
        verify(emailNotificationService, never()).sendBookingConfirmation(any());
    }

    @Test
    void shouldUpdateBookingAndSendUpdateEmail() {
        Flight flight = Flight.builder()
                .id(1L)
                .flightNumber("LO101")
                .origin("WAW")
                .destination("LHR")
                .departureTime(LocalDateTime.now().plusDays(4))
                .aircraftType(AircraftType.BOEING_737_800)
                .build();

        Booking existing = Booking.builder()
                .id(100L)
                .bookingNumber("BK-1001")
                .flight(flight)
                .seatNumber("1A")
                .firstName("Jan")
                .lastName("Kowalski")
                .email("jan.kowalski@example.com")
                .phoneNumber("+48500111222")
                .build();

        BookingUpdateRequest updateRequest = new BookingUpdateRequest(
                "5D",
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500999888"
        );

        when(bookingRepository.findByBookingNumber("BK-1001")).thenReturn(Optional.of(existing));
        when(bookingRepository.existsByFlightIdAndSeatNumberIgnoreCaseAndIdNot(1L, "5D", 100L))
                .thenReturn(false);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        BookingResponse updated = bookingService.update("BK-1001", updateRequest);

        assertThat(updated.seatNumber()).isEqualTo("5D");
        assertThat(updated.phoneNumber()).isEqualTo("+48500999888");
        verify(emailNotificationService).sendBookingUpdate(any(Booking.class));
    }

    @Test
    void shouldCancelBookingAndSendCancellationEmail() {
        Flight flight = Flight.builder()
                .id(1L)
                .flightNumber("LO101")
                .departureTime(LocalDateTime.now().plusDays(2))
                .build();

        Booking existing = Booking.builder()
                .id(100L)
                .bookingNumber("BK-1001")
                .flight(flight)
                .seatNumber("1A")
                .email("jan.kowalski@example.com")
                .build();

        when(bookingRepository.findByBookingNumber("BK-1001")).thenReturn(Optional.of(existing));

        bookingService.cancel("BK-1001");

        verify(bookingRepository).delete(existing);
        verify(emailNotificationService).sendBookingCancellation(existing);
    }

    @Test
    void shouldRejectCancellingBookingAfterFlightDeparted() {
        Flight departedFlight = Flight.builder()
                .id(1L)
                .flightNumber("LO101")
                .departureTime(LocalDateTime.now().minusHours(1))
                .build();

        Booking existing = Booking.builder()
                .id(100L)
                .bookingNumber("BK-1001")
                .flight(departedFlight)
                .seatNumber("1A")
                .email("jan.kowalski@example.com")
                .build();

        when(bookingRepository.findByBookingNumber("BK-1001")).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> bookingService.cancel("BK-1001"))
                .isInstanceOf(InvalidBookingException.class);

        verify(bookingRepository, never()).delete(any());
        verify(emailNotificationService, never()).sendBookingCancellation(any());
    }
}