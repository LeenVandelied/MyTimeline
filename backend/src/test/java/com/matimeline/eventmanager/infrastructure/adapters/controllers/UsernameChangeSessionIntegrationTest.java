package com.matimeline.eventmanager.infrastructure.adapters.controllers;

import static org.junit.jupiter.api.Assertions.assertAll;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import jakarta.persistence.EntityManager;
import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.jayway.jsonpath.JsonPath;
import com.matimeline.eventmanager.infrastructure.entities.UserEntity;
import com.matimeline.eventmanager.infrastructure.security.JwtService;
import com.matimeline.eventmanager.support.AbstractPostgresIntegrationTest;

/**
 * La session désigne son compte : un changement de username ne change ni la validité du
 * cookie, ni le compte que la session désigne. Parcourt la vraie chaîne HTTP.
 */
@SpringBootTest
@AutoConfigureMockMvc
class UsernameChangeSessionIntegrationTest extends AbstractPostgresIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private EntityManager em;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private PlatformTransactionManager txManager;

    // Sous-réseau 10.117.x.y dédié : les plafonds de débit sont tenus par IP.
    private static final AtomicInteger IP_SEQ = new AtomicInteger(0);

    private static String nextIp() {
        int n = IP_SEQ.incrementAndGet();
        return "10.117." + ((n >> 8) & 0xFF) + "." + (n & 0xFF);
    }

    private record Account(UUID id, String username) {
    }

    // Même précaution que SessionRevocationIntegrationTest sur le SecurityContext résiduel.
    @BeforeEach
    void clearSecurityContextBefore() {
        SecurityContextHolder.clearContext();
    }

    @AfterEach
    void clearSecurityContextAfter() {
        SecurityContextHolder.clearContext();
    }

    private static String newUsername() {
        return "u" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
    }

    private Account seedAccount() {
        String username = newUsername();
        UUID id = new TransactionTemplate(txManager).execute(status -> {
            UserEntity user = new UserEntity();
            user.setName("SessTest");
            user.setUsername(username);
            user.setEmail(username + "@example.test");
            user.setPassword(passwordEncoder.encode("Secret60"));
            user.setRole("ROLE_USER");
            em.persist(user);
            return user.getId();
        });
        return new Account(id, username);
    }

    private MvcResult perform(MockHttpServletRequestBuilder request) throws Exception {
        String ip = nextIp();
        return mockMvc.perform(request.with(req -> {
            req.setRemoteAddr(ip);
            return req;
        })).andReturn();
    }

    private static Cookie jwtCookie(MvcResult result) {
        Cookie jwt = result.getResponse().getCookie("jwt");
        assertNotNull(jwt, "cookie jwt attendu");
        return jwt;
    }

    private Cookie login(Account account) throws Exception {
        MvcResult result = perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"username\":\"" + account.username() + "\",\"password\":\"Secret60\"}"));
        assertEquals(200, result.getResponse().getStatus(), "login");
        return jwtCookie(result);
    }

    private void changeUsername(Cookie jwt, Account account, String username) throws Exception {
        MvcResult result = perform(patch("/api/me")
                .cookie(jwt)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"SessTest\",\"username\":\"" + username
                        + "\",\"email\":\"" + account.username() + "@example.test\"}"));
        assertEquals(200, result.getResponse().getStatus(), "changement de username");
    }

    private void assertResolves(String path, Cookie jwt, UUID id, String username) throws Exception {
        MvcResult result = perform(get(path).cookie(jwt));
        assertEquals(200, result.getResponse().getStatus(), "statut de GET " + path);
        String json = result.getResponse().getContentAsString();
        assertAll("compte rendu par GET " + path,
                () -> assertEquals(id.toString(), JsonPath.read(json, "$.id"), "id du compte"),
                () -> assertEquals(username, JsonPath.read(json, "$.username"), "username du compte"));
    }

    private Cookie refresh(Cookie jwt) throws Exception {
        MvcResult result = perform(post("/api/auth/refresh").cookie(jwt));
        assertEquals(200, result.getResponse().getStatus(), "statut de POST /api/auth/refresh");
        return jwtCookie(result);
    }

    /** Le premier compte change de username, puis un second compte prend celui qu'il a libéré. */
    private record Handover(Cookie firstCookie, UUID firstId, String firstUsername) {
    }

    private Handover handOverUsername() throws Exception {
        Account first = seedAccount();
        Cookie firstCookie = login(first);
        String renamed = newUsername();
        changeUsername(firstCookie, first, renamed);

        Account second = seedAccount();
        changeUsername(login(second), second, first.username());

        return new Handover(firstCookie, first.id(), renamed);
    }

    @Test
    void me_and_protectedRoute_afterUsernameChange_acceptSameCookie() throws Exception {
        Account account = seedAccount();
        Cookie jwt = login(account);
        String renamed = newUsername();
        changeUsername(jwt, account, renamed);

        assertAll(
                () -> assertResolves("/api/auth/me", jwt, account.id(), renamed),
                () -> assertResolves("/api/me", jwt, account.id(), renamed));
    }

    @Test
    void refresh_afterUsernameChange_acceptsSameCookie() throws Exception {
        Account account = seedAccount();
        Cookie jwt = login(account);
        String renamed = newUsername();
        changeUsername(jwt, account, renamed);

        assertResolves("/api/me", refresh(jwt), account.id(), renamed);
    }

    @Test
    void me_resolvesTheAccountOfTheSession() throws Exception {
        Handover handover = handOverUsername();

        assertResolves("/api/auth/me", handover.firstCookie(), handover.firstId(), handover.firstUsername());
    }

    @Test
    void protectedRoute_resolvesTheAccountOfTheSession() throws Exception {
        Handover handover = handOverUsername();

        assertResolves("/api/me", handover.firstCookie(), handover.firstId(), handover.firstUsername());
    }

    @Test
    void refresh_keepsTheAccountOfTheSession() throws Exception {
        Handover handover = handOverUsername();

        assertResolves("/api/me", refresh(handover.firstCookie()), handover.firstId(), handover.firstUsername());
    }

    @Test
    void tokenWithoutJti_isRefused() throws Exception {
        // La surcharge par username n'émet pas de jti : aucune session à désigner.
        Cookie jwt = new Cookie("jwt", jwtService.generateToken(seedAccount().username()));

        assertAll(
                () -> assertEquals(401, perform(get("/api/auth/me").cookie(jwt)).getResponse().getStatus(),
                        "statut de GET /api/auth/me"),
                () -> assertEquals(401, perform(post("/api/auth/refresh").cookie(jwt)).getResponse().getStatus(),
                        "statut de POST /api/auth/refresh"),
                () -> assertEquals(401, perform(get("/api/me").cookie(jwt)).getResponse().getStatus(),
                        "statut de GET /api/me"));
    }
}
