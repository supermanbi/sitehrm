package com.example.SiteHrm.auth;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

	private static final Map<String, MockUser> USERS = Map.of(
			"admin@sitehrm.local", new MockUser("1", "admin", "admin@sitehrm.local", "ROLE_ADMIN", false, "Password123!"),
			"deputy@sitehrm.local", new MockUser("2", "deputy", "deputy@sitehrm.local", "ROLE_DEPUTY", false, "Password123!"),
			"safety@sitehrm.local", new MockUser("3", "safety", "safety@sitehrm.local", "ROLE_SAFETY", false, "Password123!"),
			"engineer@sitehrm.local", new MockUser("4", "engineer", "engineer@sitehrm.local", "ROLE_ENGINEER", false, "Password123!"),
			"staff@sitehrm.local", new MockUser("5", "staff", "staff@sitehrm.local", "ROLE_STAFF", false, "Password123!"),
			"temp", new MockUser("6", "temp", "temp@sitehrm.local", "ROLE_TEMP", true, "Password123!"),
			"disabled", new MockUser("7", "disabled", "disabled@sitehrm.local", "ROLE_TEMP", false, "Password123!"));

	public LoginResponse login(LoginRequest request) {
		String username = normalize(request.username());
		MockUser user = USERS.get(username);

		if (user == null) {
			throw new AuthException(AuthErrorCode.INVALID_USERNAME, HttpStatus.UNAUTHORIZED);
		}
		if ("locked".equals(username)) {
			throw new AuthException(AuthErrorCode.ACCOUNT_LOCKED, HttpStatus.LOCKED);
		}
		if ("disabled".equals(username)) {
			throw new AuthException(AuthErrorCode.ACCOUNT_DISABLED, HttpStatus.FORBIDDEN);
		}
		if (!user.password().equals(request.password())) {
			throw new AuthException(AuthErrorCode.INVALID_PASSWORD, HttpStatus.UNAUTHORIZED);
		}

		UserDto userDto = new UserDto(user.id(), user.username(), user.email(), user.role(), user.mustChangePw());
		return new LoginResponse(createJwt(userDto, 900), createJwt(userDto, 604800), userDto);
	}

	private String normalize(String value) {
		return value == null ? "" : value.trim().toLowerCase();
	}

	private String createJwt(UserDto user, long expiresInSeconds) {
		long exp = Instant.now().plusSeconds(expiresInSeconds).getEpochSecond();
		String header = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
		String payload = "{\"sub\":\"" + escapeJson(user.id()) + "\",\"role\":\"" + escapeJson(user.role())
				+ "\",\"exp\":" + exp + "}";
		return base64Url(header) + "." + base64Url(payload) + "." + base64Url("mock-signature");
	}

	private String base64Url(String value) {
		return Base64.getUrlEncoder().withoutPadding().encodeToString(value.getBytes(StandardCharsets.UTF_8));
	}

	private String escapeJson(String value) {
		return value.replace("\\", "\\\\").replace("\"", "\\\"");
	}

	private record MockUser(String id, String username, String email, String role, boolean mustChangePw, String password) {
	}
}
