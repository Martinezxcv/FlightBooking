package com.example.flights.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.flights.dto.flight.FlightRequest;
import com.example.flights.dto.flight.FlightResponse;
import com.example.flights.enums.AircraftType;
import com.example.flights.enums.TripType;
import com.example.flights.exception.ConflictException;
import com.example.flights.exception.ResourceNotFoundException;
import com.example.flights.model.Booking;
import com.example.flights.model.Flight;
import com.example.flights.repository.BookingRepository;
import com.example.flights.repository.FlightRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class FlightServiceTest {

    @Mock
    private FlightRepository flightRepository;

    @Mock
    private BookingRepository bookingRepository;

    @InjectMocks
    private FlightService flightService;

    @Test
    void shouldCreateFlightAndComputeAvailableSeats() {
        LocalDateTime departure = LocalDateTime.now().plusDays(3);
        FlightRequest request = new FlightRequest(
                "lo555",
                "gdn",
                "cph",
                departure,
                95,
                TripType.ONE_WAY,
                null,
                AircraftType.EMBRAER_E195
        );

        when(flightRepository.existsByFlightNumber("LO555")).thenReturn(false);
        when(flightRepository.save(any(Flight.class))).thenAnswer(invocation -> {
            Flight flight = invocation.getArgument(0);
            flight.setId(10L);
            return flight;
        });
        when(bookingRepository.findByFlightId(10L)).thenReturn(List.of(
                Booking.builder().seatNumber("1A").build(),
                Booking.builder().seatNumber("2B").build()
        ));

        FlightResponse response = flightService.create(request);

        assertThat(response.flightNumber()).isEqualTo("LO555");
        assertThat(response.origin()).isEqualTo("GDN");
        assertThat(response.destination()).isEqualTo("CPH");
        assertThat(response.availableSeats())
                .hasSize(AircraftType.EMBRAER_E195.generateSeatMap().size() - 2)
                .doesNotContain("1A", "2B");
    }

    @Test
    void shouldRejectDuplicateFlightNumberOnCreate() {
        FlightRequest request = new FlightRequest(
                "LO101",
                "WAW",
                "LHR",
                LocalDateTime.now().plusDays(2),
                165,
                TripType.ONE_WAY,
                null,
                AircraftType.BOEING_737_800
        );

        when(flightRepository.existsByFlightNumber("LO101")).thenReturn(true);

        assertThatThrownBy(() -> flightService.create(request))
                .isInstanceOf(ConflictException.class);

        verify(flightRepository, never()).save(any());
    }

    @Test
    void shouldRejectRoundTripWhenReturnTimeIsBeforeDeparture() {
        LocalDateTime departure = LocalDateTime.now().plusDays(5);
        LocalDateTime invalidReturn = departure.minusHours(2);

        FlightRequest request = new FlightRequest(
                "LO202",
                "WAW",
                "AMS",
                departure,
                130,
                TripType.ROUND_TRIP,
                invalidReturn,
                AircraftType.AIRBUS_A320
        );

        when(flightRepository.existsByFlightNumber("LO202")).thenReturn(false);

        assertThatThrownBy(() -> flightService.create(request))
                .isInstanceOf(IllegalArgumentException.class);

        verify(flightRepository, never()).save(any());
    }

    @Test
    void shouldThrowWhenDeletingFlightWithExistingBookings() {
        Flight flight = Flight.builder()
                .id(1L)
                .flightNumber("LO101")
                .build();

        when(flightRepository.findByFlightNumber("LO101")).thenReturn(Optional.of(flight));
        when(bookingRepository.existsByFlightId(1L)).thenReturn(true);

        assertThatThrownBy(() -> flightService.delete("LO101"))
                .isInstanceOf(ConflictException.class);

        verify(flightRepository, never()).delete(any());
    }

    @Test
    void shouldThrowNotFoundWhenFlightDoesNotExist() {
        when(flightRepository.findByFlightNumber("UNKNOWN")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> flightService.findByFlightNumber("UNKNOWN"))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}