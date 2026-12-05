package com.example.flights.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.example.flights.enums.AircraftType;
import com.example.flights.enums.TripType;
import com.example.flights.model.Flight;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.dao.DataIntegrityViolationException;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class FlightRepositoryTest {

    @Autowired
    private FlightRepository flightRepository;

    @Autowired
    private TestEntityManager entityManager;

    @Test
    void shouldFindAndCheckFlightByNumberAndRoute() {
        Flight saved = flightRepository.saveAndFlush(Flight.builder()
                .flightNumber("LO555")
                .origin("SZZ")
                .destination("BCN")
                .departureTime(LocalDateTime.now().plusDays(3))
                .durationMinutes(165)
                .tripType(TripType.ONE_WAY)
                .aircraftType(AircraftType.EMBRAER_E195)
                .build());

        assertThat(flightRepository.findByFlightNumber("LO555"))
                .isPresent()
                .get()
                .extracting(Flight::getId)
                .isEqualTo(saved.getId());
        assertThat(flightRepository.existsByFlightNumber("LO555")).isTrue();
        assertThat(flightRepository.existsByFlightNumberAndIdNot("LO555", saved.getId())).isFalse();
        assertThat(flightRepository.findByOriginIgnoreCaseAndDestinationIgnoreCase("szz", "bcn"))
                .hasSize(1);
    }

    @Test
    void shouldRejectDuplicateFlightNumber() {
        flightRepository.saveAndFlush(Flight.builder()
                .flightNumber("LO600")
                .origin("WAW")
                .destination("CDG")
                .departureTime(LocalDateTime.now().plusDays(2))
                .durationMinutes(140)
                .tripType(TripType.ONE_WAY)
                .aircraftType(AircraftType.AIRBUS_A320)
                .build());

        Flight duplicate = Flight.builder()
                .flightNumber("LO600")
                .origin("WAW")
                .destination("FRA")
                .departureTime(LocalDateTime.now().plusDays(4))
                .durationMinutes(115)
                .tripType(TripType.ONE_WAY)
                .aircraftType(AircraftType.BOEING_737_800)
                .build();

        assertThatThrownBy(() -> {
            flightRepository.saveAndFlush(duplicate);
            entityManager.flush();
        }).isInstanceOf(DataIntegrityViolationException.class);
    }
}