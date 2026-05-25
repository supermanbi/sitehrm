(function () {
	"use strict";

	var form = document.getElementById("loginForm");
	var usernameInput = document.getElementById("username");
	var passwordInput = document.getElementById("password");
	var usernameError = document.getElementById("usernameError");
	var passwordError = document.getElementById("passwordError");
	var serverError = document.getElementById("serverError");
	var systemError = document.getElementById("systemError");
	var loginButton = document.getElementById("loginButton");
	var microsoftButton = document.getElementById("microsoftButton");
	var togglePassword = document.getElementById("togglePassword");
	var failedPasswordAttempts = 0;
	var isSubmitting = false;

	var roleLandingPages = {
		ROLE_ADMIN: "/dashboard-admin",
		ROLE_DEPUTY: "/dashboard-admin",
		ROLE_SAFETY: "/dashboard-reports",
		ROLE_ENGINEER: "/check-in",
		ROLE_STAFF: "/self-check-in",
		ROLE_TEMP: "/self-check-in"
	};

	var errorMessages = {
		INVALID_USERNAME: "Tài khoản không hợp lệ",
		INVALID_PASSWORD: "Mật khẩu không đúng. Vui lòng thử lại",
		ACCOUNT_LOCKED: "Tài khoản bị tạm khóa. Vui lòng liên hệ Admin",
		ACCOUNT_DISABLED: "Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ Admin",
		MICROSOFT_UNAUTHORIZED: "Tài khoản chưa được cấp quyền",
		MICROSOFT_NOT_CONFIGURED: "Microsoft 365 SSO chưa được cấu hình",
		SERVER_ERROR: "Hệ thống đang gặp lỗi. Vui lòng thử lại"
	};

	init();

	function init() {
		form.addEventListener("submit", handleSubmit);
		usernameInput.addEventListener("blur", function () {
			validateUsername(true);
			updateSubmitState();
		});
		usernameInput.addEventListener("input", function () {
			clearServerError();
			validateUsername(false);
			updateSubmitState();
		});
		passwordInput.addEventListener("input", function () {
			clearServerError();
			validatePassword(false);
			updateSubmitState();
		});
		togglePassword.addEventListener("click", togglePasswordVisibility);
		microsoftButton.addEventListener("click", function () {
			window.location.assign("/auth/microsoft");
		});
		showQueryError();
		updateSubmitState();
	}

	function handleSubmit(event) {
		event.preventDefault();
		clearServerError();
		hideSystemError();

		var isValid = validateUsername(true) && validatePassword(true);
		updateSubmitState();
		if (!isValid || isSubmitting) {
			focusFirstInvalid();
			return;
		}

		setLoading(true);
		login({
			username: sanitize(usernameInput.value),
			password: passwordInput.value
		})
			.then(function (data) {
				failedPasswordAttempts = 0;
				persistAuth(data);
				redirectAfterLogin(data.user);
			})
			.catch(handleLoginError)
			.finally(function () {
				setLoading(false);
			});
	}

	function validateUsername(showRequired) {
		var value = usernameInput.value.trim();
		if (!value) {
			return setFieldError(usernameInput, usernameError, showRequired ? "Vui lòng nhập tài khoản" : "");
		}

		var looksLikeEmail = value.indexOf("@") >= 0;
		if (looksLikeEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
			return setFieldError(usernameInput, usernameError, "Tài khoản không hợp lệ");
		}

		return setFieldError(usernameInput, usernameError, "");
	}

	function validatePassword(showRequired) {
		var value = passwordInput.value;
		if (!value) {
			return setFieldError(passwordInput, passwordError, showRequired ? "Vui lòng nhập mật khẩu" : "");
		}
		if (value.length < 8) {
			return setFieldError(passwordInput, passwordError, "Mật khẩu tối thiểu 8 ký tự");
		}

		return setFieldError(passwordInput, passwordError, "");
	}

	function setFieldError(input, errorNode, message) {
		errorNode.textContent = message;
		input.classList.toggle("is-invalid", Boolean(message));
		input.setAttribute("aria-invalid", Boolean(message).toString());
		return !message;
	}

	function focusFirstInvalid() {
		if (usernameInput.classList.contains("is-invalid")) {
			usernameInput.focus();
			return;
		}
		if (passwordInput.classList.contains("is-invalid")) {
			passwordInput.focus();
		}
	}

	function updateSubmitState() {
		var hasValues = usernameInput.value.trim() && passwordInput.value;
		var hasErrors = usernameError.textContent || passwordError.textContent;
		loginButton.disabled = isSubmitting || !hasValues || Boolean(hasErrors);
	}

	function setLoading(loading) {
		isSubmitting = loading;
		loginButton.classList.toggle("is-loading", loading);
		loginButton.disabled = loading;
		microsoftButton.disabled = loading;
		loginButton.querySelector(".button-text").textContent = loading ? "Đang đăng nhập..." : "ĐĂNG NHẬP";
		if (!loading) {
			updateSubmitState();
		}
	}

	function togglePasswordVisibility() {
		var show = passwordInput.type === "password";
		passwordInput.type = show ? "text" : "password";
		togglePassword.setAttribute("aria-label", show ? "Ẩn mật khẩu" : "Hiện mật khẩu");
		togglePassword.setAttribute("title", show ? "Ẩn mật khẩu" : "Hiện mật khẩu");
	}

	function login(payload) {
		return fetch("/auth/login", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"Accept": "application/json"
			},
			credentials: "same-origin",
			body: JSON.stringify(payload)
		}).then(function (response) {
			if (!response.ok) {
				return response.json().catch(function () {
					return { code: "SERVER_ERROR" };
				}).then(function (error) {
					throw error;
				});
			}
			return response.json();
		});
	}

	function handleLoginError(error) {
		var code = error && error.code ? error.code : "NETWORK_ERROR";
		if (code === "NETWORK_ERROR" || code === "SERVER_ERROR") {
			showSystemError();
			return;
		}

		if (code === "INVALID_PASSWORD") {
			failedPasswordAttempts += 1;
			passwordInput.value = "";
			setFieldError(passwordInput, passwordError, failedPasswordAttempts >= 5
				? errorMessages.ACCOUNT_LOCKED
				: errorMessages.INVALID_PASSWORD);
			passwordInput.focus();
			updateSubmitState();
			return;
		}

		if (code === "INVALID_USERNAME") {
			setFieldError(usernameInput, usernameError, errorMessages.INVALID_USERNAME);
			usernameInput.focus();
			updateSubmitState();
			return;
		}

		showServerError(errorMessages[code] || errorMessages.SERVER_ERROR);
		if (code === "ACCOUNT_LOCKED" || code === "ACCOUNT_DISABLED") {
			usernameInput.focus();
		}
	}

	function persistAuth(data) {
		localStorage.setItem("sitehrm.accessToken", data.accessToken);
		localStorage.setItem("sitehrm.refreshToken", data.refreshToken);
		localStorage.setItem("sitehrm.user", JSON.stringify(data.user));
	}

	function redirectAfterLogin(user) {
		if (user.must_change_pw) {
			window.location.assign("/change-password");
			return;
		}

		window.location.assign(roleLandingPages[user.role] || "/self-check-in");
	}

	function sanitize(value) {
		var div = document.createElement("div");
		div.textContent = value.trim();
		return div.textContent;
	}

	function showQueryError() {
		var params = new URLSearchParams(window.location.search);
		var code = params.get("error");
		if (code) {
			showServerError(errorMessages[code] || errorMessages.SERVER_ERROR);
		}
	}

	function showServerError(message) {
		serverError.hidden = false;
		serverError.textContent = message;
	}

	function clearServerError() {
		serverError.hidden = true;
		serverError.textContent = "";
	}

	function showSystemError() {
		systemError.hidden = false;
	}

	function hideSystemError() {
		systemError.hidden = true;
	}
})();
