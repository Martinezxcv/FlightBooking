package com.example.flights.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.flights.dto.flight.FlightRequest;
import com.example.flights.dto.flight.FlightResponse;
import com.example.flights.enums.AircraftType;
import com.example.flights.enums.TripType;
import com.example.flights.exception.ResourceNotFoundException;
import com.example.flights.service.FlightService;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

@WebMvcTest(FlightController.class)
class FlightControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private FlightService flightService;

    private FlightResponse sampleFlight() {
        LocalDateTime departureTime = LocalDateTime.of(2026, 12, 20, 8, 30);
        int durationMinutes = 165;
        LocalDateTime arrivalTime = departureTime.plusMinutes(durationMinutes);
        LocalDateTime returnDepartureTime = LocalDateTime.of(2026, 12, 27, 18, 0);
        LocalDateTime returnArrivalTime = returnDepartureTime.plusMinutes(durationMinutes);

        return new FlightResponse(
                "LO101",
                "WAW",
                "LHR",
                departureTime,
                arrivalTime,
                durationMinutes,
                TripType.ROUND_TRIP,
                returnDepartureTime,
                returnArrivalTime,
                AircraftType.BOEING_737_800,
                false,
                List.of("1A", "1B", "1C")
        );
    }

    @Test
    void shouldReturnAllFlights() throws Exception {
        when(flightService.findAll(null, null, null)).thenReturn(List.of(sampleFlight()));

        mockMvc.perform(get("/api/flights"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].flightNumber").value("LO101"))
                .andExpect(jsonPath("$[0].origin").value("WAW"));
    }

    @Test
    void shouldReturnFlightByNumber() throws Exception {
        when(flightService.findByFlightNumber("LO101")).thenReturn(sampleFlight());

        mockMvc.perform(get("/api/flights/LO101"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.flightNumber").value("LO101"))
                .andExpect(jsonPath("$.availableSeats[0]").value("1A"));
    }

    @Test
    void shouldReturnNotFoundWhenFlightDoesNotExist() throws Exception {
        when(flightService.findByFlightNumber("NOPE"))
                .thenThrow(new ResourceNotFoundException("Flight not found: NOPE"));

        mockMvc.perform(get("/api/flights/NOPE"))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldCreateFlightAndReturnCreatedStatus() throws Exception {
        FlightRequest request = new FlightRequest(
                "LO101",
                "WAW",
                "LHR",
                LocalDateTime.now().plusDays(5),
                165,
                TripType.ONE_WAY,
                null,
                AircraftType.BOEING_737_800
        );

        when(flightService.create(any(FlightRequest.class))).thenReturn(sampleFlight());

        mockMvc.perform(post("/api/flights")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.flightNumber").value("LO101"));
    }

    @Test
    void shouldReturnBadRequestWhenFlightRequestInvalid() throws Exception {
        FlightRequest invalidRequest = new FlightRequest(
                "",
                "",
                "LHR",
                LocalDateTime.now().minusDays(1),
                0,
                null,
                null,
                null
        );

        mockMvc.perform(post("/api/flights")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldUpdateFlight() throws Exception {
        FlightRequest request = new FlightRequest(
                "LO101",
                "WAW",
                "LHR",
                LocalDateTime.now().plusDays(6),
                170,
                TripType.ONE_WAY,
                null,
                AircraftType.AIRBUS_A320
        );

        when(flightService.update(eq("LO101"), any(FlightRequest.class))).thenReturn(sampleFlight());

        mockMvc.perform(put("/api/flights/LO101")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.flightNumber").value("LO101"));
    }

    @Test
    void shouldDeleteFlightAndReturnNoContent() throws Exception {
        mockMvc.perform(delete("/api/flights/LO101"))
                .andExpect(status().isNoContent());

        verify(flightService).delete("LO101");
    }

    @Test
    void shouldPropagateNotFoundWhenDeletingMissingFlight() throws Exception {
        doThrow(new ResourceNotFoundException("Flight not found: LO999"))
                .when(flightService).delete("LO999");

        mockMvc.perform(delete("/api/flights/LO999"))
                .andExpect(status().isNotFound());
    }
}