package com.matimeline.eventmanager.infrastructure.config;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.ZoneId;
import java.util.TimeZone;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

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

        ClockConfig.lockDefaultTimeZoneToUtc();

        assertEquals("UTC", TimeZone.getDefault().getID());
    }
}
