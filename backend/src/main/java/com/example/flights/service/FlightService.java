package com.example.flights.service;

import com.example.flights.dto.flight.FlightRequest;
import com.example.flights.dto.flight.FlightResponse;
import com.example.flights.enums.TripType;
import com.example.flights.exception.ConflictException;
import com.example.flights.exception.ResourceNotFoundException;
import com.example.flights.model.Booking;
import com.example.flights.model.Flight;
import com.example.flights.repository.BookingRepository;
import com.example.flights.repository.FlightRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FlightService {

    private final FlightRepository flightRepository;
    private final BookingRepository bookingRepository;

    public List<FlightResponse> findAll(String origin, String destination, LocalDate departureDate) {
        return loadFlights(origin, destination, departureDate).stream()
                .map(this::toResponse)
                .toList();
    }

    public List<FlightResponse> findUpcoming(String origin, String destination, LocalDate departureDate) {
        return loadFlights(origin, destination, departureDate).stream()
                .filter(flight -> !flight.isDeparted())
                .map(this::toResponse)
                .toList();
    }

    private List<Flight> loadFlights(String origin, String destination, LocalDate departureDate) {
        String normalizedOrigin = (origin != null && !origin.isBlank()) ? origin.trim() : null;
        String normalizedDestination = (destination != null && !destination.isBlank()) ? destination.trim() : null;

        LocalDateTime startOfDay = departureDate != null ? departureDate.atStartOfDay() : null;
        LocalDateTime endOfDay = departureDate != null ? departureDate.atTime(LocalTime.MAX) : null;

        if (startOfDay != null) {
            if (normalizedOrigin != null && normalizedDestination != null) {
                return flightRepository.findByOriginIgnoreCaseAndDestinationIgnoreCaseAndDepartureTimeBetween(
                        normalizedOrigin, normalizedDestination, startOfDay, endOfDay
                );
            }
            if (normalizedOrigin != null) {
                return flightRepository.findByOriginIgnoreCaseAndDepartureTimeBetween(
                        normalizedOrigin, startOfDay, endOfDay
                );
            }
            if (normalizedDestination != null) {
                return flightRepository.findByDestinationIgnoreCaseAndDepartureTimeBetween(
                        normalizedDestination, startOfDay, endOfDay
                );
            }
            return flightRepository.findByDepartureTimeBetween(startOfDay, endOfDay);
        }

        if (normalizedOrigin != null && normalizedDestination != null) {
            return flightRepository.findByOriginIgnoreCaseAndDestinationIgnoreCase(
                    normalizedOrigin,
                    normalizedDestination
            );
        }
        if (normalizedOrigin != null) {
            return flightRepository.findByOriginIgnoreCase(normalizedOrigin);
        }
        if (normalizedDestination != null) {
            return flightRepository.findByDestinationIgnoreCase(normalizedDestination);
        }
        return flightRepository.findAll();
    }

    public FlightResponse findByFlightNumber(String flightNumber) {
        return toResponse(getFlightOrThrow(flightNumber));
    }

    @Transactional
    public FlightResponse create(FlightRequest request) {
        String normalizedNumber = normalizeCode(request.flightNumber());
        if (flightRepository.existsByFlightNumber(normalizedNumber)) {
            throw new ConflictException("Flight with number " + normalizedNumber + " already exists");
        }
        validateReturnTime(request);

        Flight flight = Flight.builder()
                .flightNumber(normalizedNumber)
                .origin(normalizeCode(request.origin()))
                .destination(normalizeCode(request.destination()))
                .departureTime(request.departureTime())
                .durationMinutes(request.durationMinutes())
                .tripType(request.tripType())
                .returnDepartureTime(request.tripType() == TripType.ROUND_TRIP ? request.returnDepartureTime() : null)
                .aircraftType(request.aircraftType())
                .build();

        return toResponse(flightRepository.save(flight));
    }

    @Transactional
    public FlightResponse update(String flightNumber, FlightRequest request) {
        Flight flight = getFlightOrThrow(flightNumber);
        String normalizedNewNumber = normalizeCode(request.flightNumber());

        if (flightRepository.existsByFlightNumberAndIdNot(normalizedNewNumber, flight.getId())) {
            throw new ConflictException("Flight with number " + normalizedNewNumber + " already exists");
        }
        validateReturnTime(request);

        flight.setFlightNumber(normalizedNewNumber);
        flight.setOrigin(normalizeCode(request.origin()));
        flight.setDestination(normalizeCode(request.destination()));
        flight.setDepartureTime(request.departureTime());
        flight.setDurationMinutes(request.durationMinutes());
        flight.setTripType(request.tripType());
        flight.setReturnDepartureTime(request.tripType() == TripType.ROUND_TRIP ? request.returnDepartureTime() : null);
        flight.setAircraftType(request.aircraftType());

        return toResponse(flightRepository.save(flight));
    }

    @Transactional
    public void delete(String flightNumber) {
        Flight flight = getFlightOrThrow(flightNumber);
        if (bookingRepository.existsByFlightId(flight.getId())) {
            throw new ConflictException("Cannot delete flight " + flight.getFlightNumber() + " because bookings exist");
        }
        flightRepository.delete(flight);
    }

    public Flight getFlightOrThrow(String flightNumber) {
        String normalized = normalizeCode(flightNumber);
        return flightRepository.findByFlightNumber(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Flight not found: " + normalized));
    }

    private void validateReturnTime(FlightRequest request) {
        if (request.tripType() == TripType.ROUND_TRIP) {
            if (request.returnDepartureTime() == null || !request.returnDepartureTime().isAfter(request.departureTime())) {
                throw new IllegalArgumentException("Return departure time must be after departure time for ROUND_TRIP");
            }
        }
    }

    private FlightResponse toResponse(Flight flight) {
        Set<String> takenSeats = bookingRepository.findByFlightId(flight.getId()).stream()
                .map(Booking::getSeatNumber)
                .map(String::toUpperCase)
                .collect(Collectors.toSet());

        List<String> availableSeats = flight.getAircraftType().generateSeatMap().stream()
                .filter(seat -> !takenSeats.contains(seat.toUpperCase()))
                .toList();

        LocalDateTime arrivalTime = flight.getDepartureTime() != null
                ? flight.getDepartureTime().plusMinutes(flight.getDurationMinutes())
                : null;

        LocalDateTime returnArrivalTime = flight.getReturnDepartureTime() != null
                ? flight.getReturnDepartureTime().plusMinutes(flight.getDurationMinutes())
                : null;

        return new FlightResponse(
                flight.getFlightNumber(),
                flight.getOrigin(),
                flight.getDestination(),
                flight.getDepartureTime(),
                arrivalTime,
                flight.getDurationMinutes(),
                flight.getTripType(),
                flight.getReturnDepartureTime(),
                returnArrivalTime,
                flight.getAircraftType(),
                flight.isDeparted(),
                availableSeats
        );
    }

    private String normalizeCode(String value) {
        return value.trim().toUpperCase();
    }
}