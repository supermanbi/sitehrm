package com.example.SiteHrm.auth;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.view.RedirectView;

@RestController
@RequestMapping("/auth")
public class AuthController {

	private final AuthService authService;

	public AuthController(AuthService authService) {
		this.authService = authService;
	}

	@PostMapping("/login")
	public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
		try {
			return ResponseEntity.ok(authService.login(request));
		} catch (AuthException exception) {
			return ResponseEntity.status(exception.status()).body(new AuthErrorResponse(exception.code()));
		}
	}

	@GetMapping("/microsoft")
	public RedirectView microsoftLogin() {
		// Placeholder until Azure/Microsoft OAuth2 client registration is configured.
		return new RedirectView("/login?error=MICROSOFT_NOT_CONFIGURED");
	}

	@GetMapping("/microsoft/callback")
	public ResponseEntity<AuthErrorResponse> microsoftCallback() {
		return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
				.body(new AuthErrorResponse(AuthErrorCode.MICROSOFT_UNAUTHORIZED));
	}
}
