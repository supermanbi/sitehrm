package com.example.SiteHrm.auth;

public record UserDto(String id, String username, String email, String role, boolean must_change_pw) {
}
