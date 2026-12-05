package com.example.flights.repository;

import com.example.flights.model.Flight;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FlightRepository extends JpaRepository<Flight, Long> {

    Optional<Flight> findByFlightNumber(String flightNumber);

    boolean existsByFlightNumber(String flightNumber);

    boolean existsByFlightNumberAndIdNot(String flightNumber, Long id);

    List<Flight> findByOriginIgnoreCaseAndDestinationIgnoreCase(String origin, String destination);

    List<Flight> findByOriginIgnoreCase(String normalizedOrigin);

    List<Flight> findByDestinationIgnoreCase(String normalizedDestination);

    List<Flight> findByDepartureTimeBetween(LocalDateTime start, LocalDateTime end);

    List<Flight> findByOriginIgnoreCaseAndDepartureTimeBetween(
            String origin, LocalDateTime start, LocalDateTime end
    );

    List<Flight> findByDestinationIgnoreCaseAndDepartureTimeBetween(
            String destination, LocalDateTime start, LocalDateTime end
    );

    List<Flight> findByOriginIgnoreCaseAndDestinationIgnoreCaseAndDepartureTimeBetween(
            String origin, String destination, LocalDateTime start, LocalDateTime end
    );
}