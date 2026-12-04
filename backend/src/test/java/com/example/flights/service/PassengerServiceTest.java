package com.example.flights.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.flights.dto.passenger.PassengerRequest;
import com.example.flights.dto.passenger.PassengerResponse;
import com.example.flights.exception.ConflictException;
import com.example.flights.exception.ResourceNotFoundException;
import com.example.flights.model.Passenger;
import com.example.flights.repository.BookingRepository;
import com.example.flights.repository.PassengerRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class PassengerServiceTest {

    @Mock
    private PassengerRepository passengerRepository;

    @Mock
    private BookingRepository bookingRepository;

    @InjectMocks
    private PassengerService passengerService;

    @Test
    void shouldCreatePassengerWithNormalizedEmail() {
        PassengerRequest request = new PassengerRequest(
                "Marek",
                "Kowalczyk",
                "Marek.Kowalczyk@Example.com",
                "+48600111222"
        );

        when(passengerRepository.existsByEmailIgnoreCase("marek.kowalczyk@example.com")).thenReturn(false);
        when(passengerRepository.save(any(Passenger.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PassengerResponse response = passengerService.create(request);

        assertThat(response.email()).isEqualTo("marek.kowalczyk@example.com");
        assertThat(response.firstName()).isEqualTo("Marek");
        assertThat(response.lastName()).isEqualTo("Kowalczyk");
    }

    @Test
    void shouldRejectDuplicatePassengerEmail() {
        PassengerRequest request = new PassengerRequest(
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500111222"
        );

        when(passengerRepository.existsByEmailIgnoreCase("jan.kowalski@example.com")).thenReturn(true);

        assertThatThrownBy(() -> passengerService.create(request))
                .isInstanceOf(ConflictException.class);

        verify(passengerRepository, never()).save(any());
    }

    @Test
    void shouldThrowWhenDeletingPassengerWithBookings() {
        Passenger passenger = Passenger.builder()
                .id(5L)
                .email("jan.kowalski@example.com")
                .build();

        when(passengerRepository.findByEmailIgnoreCase("jan.kowalski@example.com"))
                .thenReturn(Optional.of(passenger));
        when(bookingRepository.existsByPassengerId(5L)).thenReturn(true);

        assertThatThrownBy(() -> passengerService.delete("jan.kowalski@example.com"))
                .isInstanceOf(ConflictException.class);

        verify(passengerRepository, never()).delete(any());
    }

    @Test
    void shouldThrowNotFoundWhenPassengerMissing() {
        when(passengerRepository.findByEmailIgnoreCase("missing@example.com"))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> passengerService.findByEmail("missing@example.com"))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}