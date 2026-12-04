package com.example.flights.enums;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum AircraftType {
    BOEING_737_800(30, List.of("A", "B", "C", "D", "E", "F")),
    AIRBUS_A320(28, List.of("A", "B", "C", "D", "E", "F")),
    EMBRAER_E195(25, List.of("A", "B", "C", "D"));

    private final int rows;
    private final List<String> seatLetters;

    public List<String> generateSeatMap() {
        List<String> seats = new ArrayList<>(rows * seatLetters.size());
        for (int row = 1; row <= rows; row++) {
            for (String letter : seatLetters) {
                seats.add(row + letter);
            }
        }
        return List.copyOf(seats);
    }

    public boolean isValidSeat(String seatNumber) {
        if (seatNumber == null || seatNumber.isBlank()) {
            return false;
        }
        String normalized = seatNumber.trim().toUpperCase(Locale.ROOT);
        return generateSeatMap().contains(normalized);
    }
}