package com.example.flights.controller;

import com.example.flights.dto.booking.BookingCreateRequest;
import com.example.flights.dto.booking.BookingResponse;
import com.example.flights.dto.booking.BookingUpdateRequest;
import com.example.flights.service.BookingService;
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
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @GetMapping
    public ResponseEntity<List<BookingResponse>> getAllBookings(
            @RequestParam(required = false) String flightNumber,
            @RequestParam(required = false) String email
    ) {
        return ResponseEntity.ok(bookingService.findAll(flightNumber, email));
    }

    @GetMapping("/{bookingNumber}")
    public ResponseEntity<BookingResponse> getBooking(@PathVariable String bookingNumber) {
        return ResponseEntity.ok(bookingService.findByBookingNumber(bookingNumber));
    }

    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(@Valid @RequestBody BookingCreateRequest request) {
        BookingResponse created = bookingService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{bookingNumber}")
                .buildAndExpand(created.bookingNumber())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{bookingNumber}")
    public ResponseEntity<BookingResponse> updateBooking(
            @PathVariable String bookingNumber,
            @Valid @RequestBody BookingUpdateRequest request
    ) {
        return ResponseEntity.ok(bookingService.update(bookingNumber, request));
    }

    @DeleteMapping("/{bookingNumber}")
    public ResponseEntity<Void> cancelBooking(@PathVariable String bookingNumber) {
        bookingService.cancel(bookingNumber);
        return ResponseEntity.noContent().build();
    }
}