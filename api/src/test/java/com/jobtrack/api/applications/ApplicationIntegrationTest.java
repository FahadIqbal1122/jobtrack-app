package com.jobtrack.api.applications;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.jayway.jsonpath.JsonPath;
import com.jobtrack.api.TestcontainersConfiguration;
import com.jobtrack.api.support.TestUsers;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class ApplicationIntegrationTest {

    private static final String BASE = "/api/v1/applications";

    @Autowired
    MockMvc mvc;

    String token;

    @BeforeEach
    void newUser() throws Exception {
        token = TestUsers.registerAndLogin(mvc);   // each test gets its own, empty account
    }

    @Test
    void createReturns201WithInitialHistory() throws Exception {
        mvc.perform(post(BASE).header(HttpHeaders.AUTHORIZATION, token).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"company":"Google","role":"DevOps Engineer","location":"Dubai",
                                 "jobUrl":"https://careers.google.com/x","salaryMin":10000,"salaryMax":15000,
                                 "appliedAt":"2026-12-01"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().exists(HttpHeaders.LOCATION))
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.status").value("APPLIED"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.events", hasSize(1)))
                .andExpect(jsonPath("$.events[0].toStatus").value("APPLIED"));
    }

    @Test
    void listFiltersByStatusAndSearchAndHidesHistory() throws Exception {
        create("Google", "DevOps Engineer", "APPLIED");
        create("Amazon", "SRE", "INTERVIEW");
        create("Careem", "Platform Engineer", "INTERVIEW");

        mvc.perform(get(BASE).header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].events").doesNotExist());

        mvc.perform(get(BASE).param("status", "INTERVIEW").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(jsonPath("$", hasSize(2)));

        mvc.perform(get(BASE).param("q", "platform").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].company").value("Careem"));

        mvc.perform(get(BASE).param("sort", "company").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(jsonPath("$[0].company").value("Amazon"));
    }

    @Test
    void patchStatusAddsHistoryEntry() throws Exception {
        String id = create("Google", "DevOps Engineer", "APPLIED");

        mvc.perform(patch(BASE + "/" + id).header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"INTERVIEW\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("INTERVIEW"))
                .andExpect(jsonPath("$.company").value("Google"))          // untouched field kept
                .andExpect(jsonPath("$.events", hasSize(2)));

        mvc.perform(get(BASE + "/" + id).header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(jsonPath("$.events", hasSize(2)));
    }

    @Test
    void otherUsersApplicationIs404() throws Exception {
        String id = create("Google", "DevOps Engineer", "APPLIED");
        String otherToken = TestUsers.registerAndLogin(mvc);

        mvc.perform(get(BASE + "/" + id).header(HttpHeaders.AUTHORIZATION, otherToken))
                .andExpect(status().isNotFound());
        mvc.perform(delete(BASE + "/" + id).header(HttpHeaders.AUTHORIZATION, otherToken))
                .andExpect(status().isNotFound());
        mvc.perform(get(BASE).header(HttpHeaders.AUTHORIZATION, otherToken))
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void deleteReturns204ThenGone() throws Exception {
        String id = create("Google", "DevOps Engineer", "APPLIED");

        mvc.perform(delete(BASE + "/" + id).header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isNoContent());
        mvc.perform(get(BASE + "/" + id).header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isNotFound());
    }

    @Test
    void validationErrorsAre400() throws Exception {
        mvc.perform(post(BASE).header(HttpHeaders.AUTHORIZATION, token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"company\":\"\",\"role\":\"SRE\",\"jobUrl\":\"not a url\",\"salaryMin\":20,\"salaryMax\":10}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.company").exists())
                .andExpect(jsonPath("$.errors.jobUrl").exists())
                .andExpect(jsonPath("$.errors.salaryRangeValid").exists());

        mvc.perform(get(BASE).param("sort", "password").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isBadRequest());
        mvc.perform(get(BASE).param("status", "HIRED").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isBadRequest());
    }

    @Test
    void requiresAuthentication() throws Exception {
        mvc.perform(get(BASE)).andExpect(status().isUnauthorized());
    }

    private String create(String company, String role, String status) throws Exception {
        String body = "{\"company\":\"" + company + "\",\"role\":\"" + role + "\",\"status\":\"" + status + "\"}";
        String json = mvc.perform(post(BASE).header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }
}
