package com.example.flights.repository;

import com.example.flights.model.Booking;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    Optional<Booking> findByBookingNumber(String bookingNumber);

    boolean existsByBookingNumber(String bookingNumber);

    boolean existsByFlightId(Long flightId);

    boolean existsByPassengerId(Long passengerId);

    boolean existsByFlightIdAndSeatNumberIgnoreCase(Long flightId, String seatNumber);

    boolean existsByFlightIdAndSeatNumberIgnoreCaseAndIdNot(Long flightId, String seatNumber, Long id);

    List<Booking> findByFlightId(Long flightId);

    List<Booking> findByPassengerId(Long passengerId);
}