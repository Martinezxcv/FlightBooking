package com.example.flights.repository;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.flights.model.Passenger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class PassengerRepositoryTest {

    @Autowired
    private PassengerRepository passengerRepository;

    @Test
    void shouldFindAndCheckPassengerByEmailAndLastName() {
        Passenger saved = passengerRepository.saveAndFlush(Passenger.builder()
                .firstName("Marek")
                .lastName("Kowalczyk")
                .email("marek.kowalczyk@example.com")
                .phoneNumber("+48600111222")
                .build());

        assertThat(passengerRepository.findByEmailIgnoreCase("MAREK.KOWALCZYK@EXAMPLE.COM"))
                .isPresent()
                .get()
                .extracting(Passenger::getId)
                .isEqualTo(saved.getId());
        assertThat(passengerRepository.existsByEmailIgnoreCase("marek.kowalczyk@example.com")).isTrue();
        assertThat(passengerRepository.existsByEmailIgnoreCaseAndIdNot(
                "marek.kowalczyk@example.com", saved.getId()))
                .isFalse();
        assertThat(passengerRepository.findByLastNameContainingIgnoreCase("kowalczyk"))
                .hasSize(1);
    }
}