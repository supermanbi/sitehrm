package com.example.SiteHrm.auth;

import org.springframework.http.HttpStatus;

public class AuthException extends RuntimeException {

	private final AuthErrorCode code;
	private final HttpStatus status;

	public AuthException(AuthErrorCode code, HttpStatus status) {
		super(code.name());
		this.code = code;
		this.status = status;
	}

	public AuthErrorCode code() {
		return code;
	}

	public HttpStatus status() {
		return status;
	}
}
