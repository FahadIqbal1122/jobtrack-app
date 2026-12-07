package com.jobtrack.api.auth;

import java.time.Instant;
import java.util.UUID;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Service;

import com.jobtrack.api.users.User;

/** Issues access/refresh tokens and reads refresh tokens. */
@Service
public class TokenService {

    private final JwtEncoder encoder;
    private final JwtDecoder refreshDecoder;
    private final JwtProperties properties;

    public TokenService(JwtEncoder encoder, JwtConfig jwtConfig, JwtProperties properties) {
        this.encoder = encoder;
        this.refreshDecoder = jwtConfig.decoderFor(JwtConfig.REFRESH);
        this.properties = properties;
    }

    /** Short-lived token sent as "Authorization: Bearer ..." on every API call. */
    public String createAccessToken(User user) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(properties.issuer())
                .subject(user.getId().toString())          // "sub" = who the token belongs to
                .claim("email", user.getEmail())
                .claim(JwtConfig.TOKEN_TYPE_CLAIM, JwtConfig.ACCESS)
                .issuedAt(now)
                .expiresAt(now.plus(properties.accessTokenTtl()))
                .build();
        return encode(claims);
    }

    /** Long-lived token stored in an HttpOnly cookie, only used to get a new access token. */
    public String createRefreshToken(User user) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(properties.issuer())
                .subject(user.getId().toString())
                .claim(JwtConfig.TOKEN_TYPE_CLAIM, JwtConfig.REFRESH)
                .issuedAt(now)
                .expiresAt(now.plus(properties.refreshTokenTtl()))
                .build();
        return encode(claims);
    }

    /** Returns the user id inside a valid refresh token, or throws InvalidCredentialsException. */
    public UUID userIdFromRefreshToken(String token) {
        try {
            return UUID.fromString(refreshDecoder.decode(token).getSubject());
        } catch (JwtException | IllegalArgumentException e) {
            throw new InvalidCredentialsException();
        }
    }

    public long accessTokenTtlSeconds() {
        return properties.accessTokenTtl().toSeconds();
    }

    public long refreshTokenTtlSeconds() {
        return properties.refreshTokenTtl().toSeconds();
    }

    private String encode(JwtClaimsSet claims) {
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
