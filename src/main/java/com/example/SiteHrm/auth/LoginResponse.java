package com.example.SiteHrm.auth;

public record LoginResponse(String accessToken, String refreshToken, UserDto user) {
}
