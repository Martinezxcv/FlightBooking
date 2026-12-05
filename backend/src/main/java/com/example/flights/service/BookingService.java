package com.example.flights.service;

import com.example.flights.dto.booking.BookingCreateRequest;
import com.example.flights.dto.booking.BookingResponse;
import com.example.flights.dto.booking.BookingUpdateRequest;
import com.example.flights.exception.ConflictException;
import com.example.flights.exception.InvalidBookingException;
import com.example.flights.exception.ResourceNotFoundException;
import com.example.flights.model.Booking;
import com.example.flights.model.Flight;
import com.example.flights.model.Passenger;
import com.example.flights.notification.EmailSender;
import com.example.flights.repository.BookingRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BookingService {

    private final BookingRepository bookingRepository;
    private final FlightService flightService;
    private final PassengerService passengerService;
    private final EmailSender emailNotificationService;

    public List<BookingResponse> findAll(String flightNumber, String email) {
        List<Booking> bookings;
        if (flightNumber != null && !flightNumber.isBlank()) {
            Flight flight = flightService.getFlightOrThrow(flightNumber);
            bookings = bookingRepository.findByFlightId(flight.getId());
        } else if (email != null && !email.isBlank()) {
            Passenger passenger = passengerService.getPassengerOrThrow(email);
            bookings = bookingRepository.findByPassengerId(passenger.getId());
        } else {
            bookings = bookingRepository.findAll();
        }

        return bookings.stream()
                .map(this::toResponse)
                .toList();
    }

    public BookingResponse findByBookingNumber(String bookingNumber) {
        return toResponse(getBookingOrThrow(bookingNumber));
    }

    @Transactional
    public BookingResponse create(BookingCreateRequest request) {
        Flight flight = flightService.getFlightOrThrow(request.flightNumber());
        if (flight.isDeparted()) {
            throw new ConflictException("Cannot book a flight that has already departed");
        }

        String normalizedSeat = normalizeSeat(request.seatNumber());
        validateSeatOnFlight(flight, normalizedSeat);

        if (bookingRepository.existsByFlightIdAndSeatNumberIgnoreCase(flight.getId(), normalizedSeat)) {
            throw new ConflictException("Seat " + normalizedSeat + " is already taken on flight " + flight.getFlightNumber());
        }

        Passenger passenger = passengerService.findOrCreateFromBooking(
                request.firstName(),
                request.lastName(),
                request.email(),
                request.phoneNumber()
        );

        Booking booking = Booking.builder()
                .bookingNumber(generateUniqueBookingNumber())
                .flight(flight)
                .passenger(passenger)
                .seatNumber(normalizedSeat)
                .firstName(request.firstName().trim())
                .lastName(request.lastName().trim())
                .email(request.email().trim().toLowerCase())
                .phoneNumber(request.phoneNumber().trim())
                .build();

        Booking saved = bookingRepository.save(booking);
        emailNotificationService.sendBookingConfirmation(saved);
        return toResponse(saved);
    }

    @Transactional
    public BookingResponse update(String bookingNumber, BookingUpdateRequest request) {
        Booking booking = getBookingOrThrow(bookingNumber);
        Flight flight = booking.getFlight();

        if (flight.isDeparted()) {
            throw new ConflictException("Cannot modify a booking for a flight that has already departed");
        }

        String normalizedSeat = normalizeSeat(request.seatNumber());
        validateSeatOnFlight(flight, normalizedSeat);

        if (bookingRepository.existsByFlightIdAndSeatNumberIgnoreCaseAndIdNot(
                flight.getId(), normalizedSeat, booking.getId())) {
            throw new ConflictException("Seat " + normalizedSeat + " is already taken on flight " + flight.getFlightNumber());
        }

        booking.setSeatNumber(normalizedSeat);
        booking.setFirstName(request.firstName().trim());
        booking.setLastName(request.lastName().trim());
        booking.setEmail(request.email().trim().toLowerCase());
        booking.setPhoneNumber(request.phoneNumber().trim());

        Booking updated = bookingRepository.save(booking);
        emailNotificationService.sendBookingUpdate(updated);
        return toResponse(updated);
    }

    @Transactional
    public void cancel(String bookingNumber) {
        Booking booking = getBookingOrThrow(bookingNumber);
        if (booking.getFlight().isDeparted()) {
            throw new InvalidBookingException("Cannot cancel booking after flight has departed");
        }
        bookingRepository.delete(booking);
        emailNotificationService.sendBookingCancellation(booking);
    }

    private Booking getBookingOrThrow(String bookingNumber) {
        String normalized = bookingNumber.trim().toUpperCase();
        return bookingRepository.findByBookingNumber(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + normalized));
    }

    private void validateSeatOnFlight(Flight flight, String seatNumber) {
        if (!flight.getAircraftType().isValidSeat(seatNumber)) {
            throw new InvalidBookingException(
                    "Seat " + seatNumber + " is invalid for aircraft " + flight.getAircraftType()
            );
        }
    }

    private String generateUniqueBookingNumber() {
        String candidate;
        do {
            String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
            candidate = "BK-" + suffix;
        } while (bookingRepository.existsByBookingNumber(candidate));
        return candidate;
    }

    private String normalizeSeat(String seatNumber) {
        return seatNumber.trim().toUpperCase();
    }

    private BookingResponse toResponse(Booking booking) {
        Flight flight = booking.getFlight();
        LocalDateTime arrivalTime = flight.getDepartureTime() != null
                ? flight.getDepartureTime().plusMinutes(flight.getDurationMinutes())
                : null;

        return new BookingResponse(
                booking.getBookingNumber(),
                flight.getFlightNumber(),
                flight.getOrigin(),
                flight.getDestination(),
                flight.getDepartureTime(),
                arrivalTime,
                flight.getDurationMinutes(),
                booking.getSeatNumber(),
                booking.getFirstName(),
                booking.getLastName(),
                booking.getEmail(),
                booking.getPhoneNumber()
        );
    }
}