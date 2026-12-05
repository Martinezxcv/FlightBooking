package com.example.flights.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.flights.dto.booking.BookingCreateRequest;
import com.example.flights.dto.booking.BookingResponse;
import com.example.flights.dto.booking.BookingUpdateRequest;
import com.example.flights.exception.ConflictException;
import com.example.flights.exception.ResourceNotFoundException;
import com.example.flights.service.BookingService;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

@WebMvcTest(BookingController.class)
class BookingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private BookingService bookingService;

    private BookingResponse sampleBooking() {
        LocalDateTime departureTime = LocalDateTime.of(2026, 12, 20, 8, 30);
        int durationMinutes = 165;
        return new BookingResponse(
                "BK-1001",
                "LO101",
                "WAW",
                "LHR",
                departureTime,
                departureTime.plusMinutes(durationMinutes),
                durationMinutes,
                "1A",
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500111222"
        );
    }

    @Test
    void shouldReturnAllBookings() throws Exception {
        when(bookingService.findAll(null, null)).thenReturn(List.of(sampleBooking()));

        mockMvc.perform(get("/api/bookings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].bookingNumber").value("BK-1001"))
                .andExpect(jsonPath("$[0].flightNumber").value("LO101"));
    }

    @Test
    void shouldReturnBookingByNumber() throws Exception {
        when(bookingService.findByBookingNumber("BK-1001")).thenReturn(sampleBooking());

        mockMvc.perform(get("/api/bookings/BK-1001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookingNumber").value("BK-1001"))
                .andExpect(jsonPath("$.seatNumber").value("1A"));
    }

    @Test
    void shouldCreateBookingAndReturnCreated() throws Exception {
        BookingCreateRequest request = new BookingCreateRequest(
                "LO101",
                "1A",
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500111222"
        );

        when(bookingService.create(any(BookingCreateRequest.class))).thenReturn(sampleBooking());

        mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.bookingNumber").value("BK-1001"));
    }

    @Test
    void shouldReturnConflictWhenSeatAlreadyTaken() throws Exception {
        BookingCreateRequest request = new BookingCreateRequest(
                "LO101",
                "1A",
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500111222"
        );

        when(bookingService.create(any(BookingCreateRequest.class)))
                .thenThrow(new ConflictException("Seat 1A is already taken"));

        mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict());
    }

    @Test
    void shouldReturnNotFoundWhenBookingDoesNotExist() throws Exception {
        when(bookingService.findByBookingNumber("BK-9999"))
                .thenThrow(new ResourceNotFoundException("Booking not found: BK-9999"));

        mockMvc.perform(get("/api/bookings/BK-9999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldUpdateBooking() throws Exception {
        BookingUpdateRequest request = new BookingUpdateRequest(
                "2B",
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500111222"
        );

        when(bookingService.update(eq("BK-1001"), any(BookingUpdateRequest.class))).thenReturn(sampleBooking());

        mockMvc.perform(put("/api/bookings/BK-1001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk());
    }

    @Test
    void shouldCancelBooking() throws Exception {
        mockMvc.perform(delete("/api/bookings/BK-1001"))
                .andExpect(status().isNoContent());

        verify(bookingService).cancel("BK-1001");
    }
}