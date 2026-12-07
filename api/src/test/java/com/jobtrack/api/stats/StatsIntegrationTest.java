package com.jobtrack.api.stats;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.jobtrack.api.TestcontainersConfiguration;
import com.jobtrack.api.support.TestUsers;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class StatsIntegrationTest {

    @Autowired
    MockMvc mvc;

    @Test
    void emptyAccountHasZerosAndNoRate() throws Exception {
        String token = TestUsers.registerAndLogin(mvc);
        mvc.perform(get("/api/v1/stats").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.byStatus.APPLIED").value(0))
                .andExpect(jsonPath("$.perWeek", Matchers.hasSize(8)))
                .andExpect(jsonPath("$.responseRate").doesNotExist());
    }

    @Test
    void countsStatusesAndResponseRate() throws Exception {
        String token = TestUsers.registerAndLogin(mvc);
        for (String s : new String[] { "WISHLIST", "APPLIED", "APPLIED", "INTERVIEW", "REJECTED" }) {
            mvc.perform(post("/api/v1/applications").header(HttpHeaders.AUTHORIZATION, token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"company\":\"C\",\"role\":\"R\",\"status\":\"" + s + "\"}"))
                    .andExpect(status().isCreated());
        }

        mvc.perform(get("/api/v1/stats").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(jsonPath("$.total").value(5))
                .andExpect(jsonPath("$.byStatus.APPLIED").value(2))
                .andExpect(jsonPath("$.byStatus.OFFER").value(0))
                .andExpect(jsonPath("$.applied").value(4))       // everything except WISHLIST
                .andExpect(jsonPath("$.responded").value(2))     // INTERVIEW + REJECTED
                .andExpect(jsonPath("$.responseRate").value(0.5))
                .andExpect(jsonPath("$.perWeek[7].count").value(5));   // all created this week
    }

    @Test
    void requiresAuthentication() throws Exception {
        mvc.perform(get("/api/v1/stats")).andExpect(status().isUnauthorized());
    }
}
