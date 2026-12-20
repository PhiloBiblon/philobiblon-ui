package io.github.philobiblon.backend.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

@RestController
public interface ProxyController {

    // Only the API endpoint (other wiki paths: 404) and the methods the API uses (others: 405).
    // Spring also routes HEAD here (as GET) and answers a plain OPTIONS itself.
    @RequestMapping(value = "/w/api.php", method = {RequestMethod.GET, RequestMethod.POST})
    String redirectToWikibase(HttpServletRequest request, @RequestBody(required = false) String body);
}
