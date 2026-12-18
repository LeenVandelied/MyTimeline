package com.matimeline.eventmanager.infrastructure.config;

import java.time.Clock;
import java.time.ZoneId;
import java.util.TimeZone;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Source de temps injectable (issue #49). Production utilise l'horloge système en UTC ;
 * un test peut surcharger ce bean (ou injecter un Clock fixe via constructeur) pour
 * piloter l'expiration des tokens (15 min) de façon déterministe sans Thread.sleep.
 */
@Configuration
public class ClockConfig {

    @Bean
    public Clock systemClock() {
        return Clock.system(ZoneId.of("UTC"));
    }

    /** Fixe la zone par défaut de la JVM à UTC, quel que soit l'hôte (appelé par DefaultTimeZoneLock). */
    public static void lockDefaultTimeZoneToUtc() {
        TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
    }
}
