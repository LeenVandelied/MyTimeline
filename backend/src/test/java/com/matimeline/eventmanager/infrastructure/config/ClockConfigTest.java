package com.matimeline.eventmanager.infrastructure.config;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.ZoneId;
import java.util.TimeZone;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.Banner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.WebApplicationType;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.Configuration;

class ClockConfigTest {

    private TimeZone originalDefault;

    @BeforeEach
    void saveDefaultZone() {
        originalDefault = TimeZone.getDefault();
    }

    @AfterEach
    void restoreDefaultZone() {
        TimeZone.setDefault(originalDefault);
    }

    @Test
    void systemClock_isUtc_whateverTheHostZone() {
        for (String hostZone : new String[] {"Europe/Paris", "America/New_York"}) {
            TimeZone.setDefault(TimeZone.getTimeZone(hostZone));

            assertEquals(ZoneId.of("UTC"), new ClockConfig().systemClock().getZone(),
                    "host zone " + hostZone);
        }
    }

    @Test
    void defaultTimeZone_isLockedToUtcAtStartup() {
        TimeZone.setDefault(TimeZone.getTimeZone("Europe/Paris"));

        SpringApplication app = new SpringApplication(EmptyConfig.class);
        app.setWebApplicationType(WebApplicationType.NONE);
        app.setBannerMode(Banner.Mode.OFF);
        try (ConfigurableApplicationContext ignored = app.run()) {
            assertEquals("UTC", TimeZone.getDefault().getID());
        }
    }

    @Configuration
    static class EmptyConfig {
    }
}
