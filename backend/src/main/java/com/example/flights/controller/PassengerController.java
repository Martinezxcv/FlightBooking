package com.example.flights.controller;

import com.example.flights.dto.passenger.PassengerRequest;
import com.example.flights.dto.passenger.PassengerResponse;
import com.example.flights.service.PassengerService;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import lombok.RequiredArgsConstructor;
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
@RequestMapping("/api/passengers")
@RequiredArgsConstructor
public class PassengerController {

    private final PassengerService passengerService;

    @GetMapping
    public ResponseEntity<List<PassengerResponse>> getAllPassengers(
            @RequestParam(required = false) String lastName
    ) {
        return ResponseEntity.ok(passengerService.findAll(lastName));
    }

    @GetMapping("/{email}")
    public ResponseEntity<PassengerResponse> getPassenger(@PathVariable String email) {
        return ResponseEntity.ok(passengerService.findByEmail(email));
    }

    @PostMapping
    public ResponseEntity<PassengerResponse> createPassenger(@Valid @RequestBody PassengerRequest request) {
        PassengerResponse created = passengerService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{email}")
                .buildAndExpand(created.email())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{email}")
    public ResponseEntity<PassengerResponse> updatePassenger(
            @PathVariable String email,
            @Valid @RequestBody PassengerRequest request
    ) {
        return ResponseEntity.ok(passengerService.update(email, request));
    }

    @DeleteMapping("/{email}")
    public ResponseEntity<Void> deletePassenger(@PathVariable String email) {
        passengerService.delete(email);
        return ResponseEntity.noContent().build();
    }
}