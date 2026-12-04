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

import com.example.flights.dto.passenger.PassengerRequest;
import com.example.flights.dto.passenger.PassengerResponse;
import com.example.flights.exception.ResourceNotFoundException;
import com.example.flights.service.PassengerService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

@WebMvcTest(PassengerController.class)
class PassengerControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private PassengerService passengerService;

    private PassengerResponse samplePassenger() {
        return new PassengerResponse(
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500111222"
        );
    }

    @Test
    void shouldReturnAllPassengers() throws Exception {
        when(passengerService.findAll(null)).thenReturn(List.of(samplePassenger()));

        mockMvc.perform(get("/api/passengers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("jan.kowalski@example.com"))
                .andExpect(jsonPath("$[0].lastName").value("Kowalski"));
    }

    @Test
    void shouldReturnPassengerByEmail() throws Exception {
        when(passengerService.findByEmail("jan.kowalski@example.com")).thenReturn(samplePassenger());

        mockMvc.perform(get("/api/passengers/jan.kowalski@example.com"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Jan"));
    }

    @Test
    void shouldReturnNotFoundWhenPassengerDoesNotExist() throws Exception {
        when(passengerService.findByEmail("unknown@example.com"))
                .thenThrow(new ResourceNotFoundException("Passenger not found"));

        mockMvc.perform(get("/api/passengers/unknown@example.com"))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldCreatePassengerAndReturnCreated() throws Exception {
        PassengerRequest request = new PassengerRequest(
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500111222"
        );

        when(passengerService.create(any(PassengerRequest.class))).thenReturn(samplePassenger());

        mockMvc.perform(post("/api/passengers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.email").value("jan.kowalski@example.com"));
    }

    @Test
    void shouldReturnBadRequestWhenEmailInvalid() throws Exception {
        PassengerRequest invalid = new PassengerRequest(
                "Jan",
                "Kowalski",
                "not-an-email",
                "+48500111222"
        );

        mockMvc.perform(post("/api/passengers")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldUpdatePassenger() throws Exception {
        PassengerRequest request = new PassengerRequest(
                "Jan",
                "Kowalski",
                "jan.kowalski@example.com",
                "+48500999888"
        );

        when(passengerService.update(eq("jan.kowalski@example.com"), any(PassengerRequest.class)))
                .thenReturn(samplePassenger());

        mockMvc.perform(put("/api/passengers/jan.kowalski@example.com")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("jan.kowalski@example.com"));
    }

    @Test
    void shouldDeletePassenger() throws Exception {
        mockMvc.perform(delete("/api/passengers/jan.kowalski@example.com"))
                .andExpect(status().isNoContent());

        verify(passengerService).delete("jan.kowalski@example.com");
    }
}