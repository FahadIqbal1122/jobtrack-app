package com.jobtrack.api.auth;

import java.nio.charset.StandardCharsets;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

/**
 * Creates the objects that sign (encode) and verify (decode) JWTs.
 * Both use the same secret key (HMAC-SHA256, "HS256").
 */
@Configuration
public class JwtConfig {

    /** Claim that says what a token is for, so a refresh token can't be used as an access token. */
    static final String TOKEN_TYPE_CLAIM = "type";
    static final String ACCESS = "access";
    static final String REFRESH = "refresh";

    private final JwtProperties properties;

    public JwtConfig(JwtProperties properties) {
        this.properties = properties;
    }

    SecretKey secretKey() {
        return new SecretKeySpec(properties.secret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    @Bean
    JwtEncoder jwtEncoder() {
        return new NimbusJwtEncoder(new ImmutableSecret<>(secretKey()));
    }

    /**
     * Used by Spring Security on every request with an "Authorization: Bearer ..." header.
     * Only ACCESS tokens from our issuer, with a valid signature and not expired, are accepted.
     */
    @Bean
    JwtDecoder jwtDecoder() {
        return decoderFor(ACCESS);
    }

    /** Builds a decoder that accepts only tokens of the given type ("access" or "refresh"). */
    NimbusJwtDecoder decoderFor(String expectedType) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(secretKey())
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(properties.issuer()),   // checks exp, nbf, iss
                tokenType(expectedType)));
        return decoder;
    }

    private static OAuth2TokenValidator<Jwt> tokenType(String expected) {
        return jwt -> expected.equals(jwt.getClaimAsString(TOKEN_TYPE_CLAIM))
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(
                        new OAuth2Error("invalid_token", "Expected a " + expected + " token", null));
    }
}
