package com.example.SiteHrm.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PageController {

	@GetMapping({ "/", "/login" })
	public String login() {
		return "forward:/login.html";
	}

	@GetMapping("/change-password")
	public String changePassword() {
		return "forward:/pages/change-password.html";
	}

	@GetMapping("/dashboard-admin")
	public String dashboardAdmin() {
		return "forward:/pages/dashboard-admin.html";
	}

	@GetMapping("/dashboard-reports")
	public String dashboardReports() {
		return "forward:/pages/dashboard-reports.html";
	}

	@GetMapping("/check-in")
	public String checkIn() {
		return "forward:/pages/check-in.html";
	}

	@GetMapping("/self-check-in")
	public String selfCheckIn() {
		return "forward:/pages/self-check-in.html";
	}
}
