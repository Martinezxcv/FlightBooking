package com.example.flights.controller;

import com.example.flights.dto.flight.FlightRequest;
import com.example.flights.dto.flight.FlightResponse;
import com.example.flights.service.FlightService;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/flights")
@RequiredArgsConstructor
public class FlightController {

    private final FlightService flightService;

    @GetMapping
    public ResponseEntity<List<FlightResponse>> getAllFlights(
            @RequestParam(required = false) String origin,
            @RequestParam(required = false) String destination,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate departureDate
    ) {
        return ResponseEntity.ok(flightService.findAll(origin, destination, departureDate));
    }

    @GetMapping("/upcoming")
    public ResponseEntity<List<FlightResponse>> getAllUpcomingFlights(
            @RequestParam(required = false) String origin,
            @RequestParam(required = false) String destination,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate departureDate
    ) {
        return ResponseEntity.ok(flightService.findUpcoming(origin, destination, departureDate));
    }

    @GetMapping("/{flightNumber}")
    public ResponseEntity<FlightResponse> getFlight(@PathVariable String flightNumber) {
        return ResponseEntity.ok(flightService.findByFlightNumber(flightNumber));
    }

    @PostMapping
    public ResponseEntity<FlightResponse> createFlight(@Valid @RequestBody FlightRequest request) {
        FlightResponse created = flightService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{flightNumber}")
                .buildAndExpand(created.flightNumber())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{flightNumber}")
    public ResponseEntity<FlightResponse> updateFlight(
            @PathVariable String flightNumber,
            @Valid @RequestBody FlightRequest request
    ) {
        return ResponseEntity.ok(flightService.update(flightNumber, request));
    }

    @DeleteMapping("/{flightNumber}")
    public ResponseEntity<Void> deleteFlight(@PathVariable String flightNumber) {
        flightService.delete(flightNumber);
        return ResponseEntity.noContent().build();
    }
}