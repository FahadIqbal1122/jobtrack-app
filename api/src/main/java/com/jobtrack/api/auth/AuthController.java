package com.jobtrack.api.auth;

import java.util.UUID;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jobtrack.api.auth.AuthDtos.LoginRequest;
import com.jobtrack.api.auth.AuthDtos.RegisterRequest;
import com.jobtrack.api.auth.AuthDtos.TokenResponse;
import com.jobtrack.api.auth.AuthDtos.UserResponse;
import com.jobtrack.api.users.User;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    static final String REFRESH_COOKIE = "refresh_token";
    private static final String COOKIE_PATH = "/api/v1/auth";

    private final AuthService authService;
    private final TokenService tokenService;

    public AuthController(AuthService authService, TokenService tokenService) {
        this.authService = authService;
        this.tokenService = tokenService;
    }

    /** POST /api/v1/auth/register → 201 with the new user. */
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
        User user = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(UserResponse.from(user));
    }

    /** POST /api/v1/auth/login → access token in the body, refresh token in an HttpOnly cookie. */
    @PostMapping("/login")
    public ResponseEntity<TokenResponse> login(@Valid @RequestBody LoginRequest request) {
        User user = authService.authenticate(request);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie(tokenService.createRefreshToken(user)).toString())
                .body(TokenResponse.bearer(tokenService.createAccessToken(user), tokenService.accessTokenTtlSeconds()));
    }

    /** POST /api/v1/auth/refresh → a new access token, using the refresh cookie. */
    @PostMapping("/refresh")
    public TokenResponse refresh(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
        if (refreshToken == null) {
            throw new InvalidCredentialsException();
        }
        User user = authService.getById(tokenService.userIdFromRefreshToken(refreshToken));
        return TokenResponse.bearer(tokenService.createAccessToken(user), tokenService.accessTokenTtlSeconds());
    }

    /** POST /api/v1/auth/logout → deletes the refresh cookie. */
    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        ResponseCookie expired = ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true).secure(true).sameSite("Strict").path(COOKIE_PATH).maxAge(0).build();
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, expired.toString()).build();
    }

    /** GET /api/v1/auth/me → the logged-in user. Spring fills in the validated JWT. */
    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal Jwt jwt) {
        return UserResponse.from(authService.getById(UUID.fromString(jwt.getSubject())));
    }

    private ResponseCookie refreshCookie(String token) {
        return ResponseCookie.from(REFRESH_COOKIE, token)
                .httpOnly(true)          // JavaScript can't read it (protects against XSS)
                .secure(true)            // only sent over HTTPS (browsers allow http://localhost)
                .sameSite("Strict")      // not sent on requests from other sites (protects against CSRF)
                .path(COOKIE_PATH)       // only sent to /api/v1/auth/*
                .maxAge(tokenService.refreshTokenTtlSeconds())
                .build();
    }
}
