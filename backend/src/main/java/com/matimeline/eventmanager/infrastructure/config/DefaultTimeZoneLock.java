package com.matimeline.eventmanager.infrastructure.config;

import java.time.ZoneId;
import java.util.TimeZone;

import org.springframework.boot.context.event.ApplicationEnvironmentPreparedEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.core.Ordered;

/**
 * Fixe la zone par défaut de la JVM à UTC au démarrage, avant la création du contexte,
 * sans dépendre d'un profil ni d'une propriété. Enregistré dans META-INF/spring.factories.
 * Passe avant l'écouteur de journalisation de Spring Boot pour que les horodatages soient en UTC.
 */
public class DefaultTimeZoneLock implements ApplicationListener<ApplicationEnvironmentPreparedEvent>, Ordered {

    /** Zone unique de l'application, partagée avec l'horloge de ClockConfig. */
    public static final ZoneId UTC = ZoneId.of("UTC");

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }

    @Override
    public void onApplicationEvent(ApplicationEnvironmentPreparedEvent event) {
        TimeZone.setDefault(TimeZone.getTimeZone(UTC));
    }
}
