package com.kettula.retiresmart;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Starts an embedded web server that serves the RetireSmart app.
 *
 * There is no Java "business logic" here: Spring Boot serves whatever
 * files are in the ./site folder (index.html, app.js, ...). Settings
 * live in src/main/resources/application.properties.
 */
@SpringBootApplication
public class RetireSmartServerApplication {

    public static void main(String[] args) {
        SpringApplication.run(RetireSmartServerApplication.class, args);
    }
}
