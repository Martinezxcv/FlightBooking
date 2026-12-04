package com.example.flights.service;

import com.example.flights.dto.passenger.PassengerRequest;
import com.example.flights.dto.passenger.PassengerResponse;
import com.example.flights.exception.ConflictException;
import com.example.flights.exception.ResourceNotFoundException;
import com.example.flights.model.Passenger;
import com.example.flights.repository.BookingRepository;
import com.example.flights.repository.PassengerRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PassengerService {

    private final PassengerRepository passengerRepository;
    private final BookingRepository bookingRepository;

    public List<PassengerResponse> findAll(String lastName) {
        List<Passenger> passengers = (lastName != null && !lastName.isBlank())
                ? passengerRepository.findByLastNameContainingIgnoreCase(lastName.trim())
                : passengerRepository.findAll();

        return passengers.stream()
                .map(this::toResponse)
                .toList();
    }

    public PassengerResponse findByEmail(String email) {
        return toResponse(getPassengerOrThrow(email));
    }

    @Transactional
    public PassengerResponse create(PassengerRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        if (passengerRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("Passenger with email " + normalizedEmail + " already exists");
        }

        Passenger passenger = Passenger.builder()
                .firstName(request.firstName().trim())
                .lastName(request.lastName().trim())
                .email(normalizedEmail)
                .phoneNumber(request.phoneNumber().trim())
                .build();

        return toResponse(passengerRepository.save(passenger));
    }

    @Transactional
    public PassengerResponse update(String email, PassengerRequest request) {
        Passenger passenger = getPassengerOrThrow(email);
        String normalizedNewEmail = normalizeEmail(request.email());

        if (passengerRepository.existsByEmailIgnoreCaseAndIdNot(normalizedNewEmail, passenger.getId())) {
            throw new ConflictException("Passenger with email " + normalizedNewEmail + " already exists");
        }

        passenger.setFirstName(request.firstName().trim());
        passenger.setLastName(request.lastName().trim());
        passenger.setEmail(normalizedNewEmail);
        passenger.setPhoneNumber(request.phoneNumber().trim());

        return toResponse(passengerRepository.save(passenger));
    }

    @Transactional
    public void delete(String email) {
        Passenger passenger = getPassengerOrThrow(email);
        if (bookingRepository.existsByPassengerId(passenger.getId())) {
            throw new ConflictException("Cannot delete passenger " + passenger.getEmail() + " because bookings exist");
        }
        passengerRepository.delete(passenger);
    }

    @Transactional
    public Passenger findOrCreateFromBooking(String firstName, String lastName, String email, String phoneNumber) {
        String normalizedEmail = normalizeEmail(email);
        return passengerRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseGet(() -> passengerRepository.save(Passenger.builder()
                        .firstName(firstName.trim())
                        .lastName(lastName.trim())
                        .email(normalizedEmail)
                        .phoneNumber(phoneNumber.trim())
                        .build()));
    }

    public Passenger getPassengerOrThrow(String email) {
        String normalized = normalizeEmail(email);
        return passengerRepository.findByEmailIgnoreCase(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Passenger not found: " + normalized));
    }

    private PassengerResponse toResponse(Passenger passenger) {
        return new PassengerResponse(
                passenger.getFirstName(),
                passenger.getLastName(),
                passenger.getEmail(),
                passenger.getPhoneNumber()
        );
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }
}