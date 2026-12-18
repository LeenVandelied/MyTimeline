package com.matimeline.eventmanager.infrastructure.config;

import org.springframework.boot.context.event.ApplicationEnvironmentPreparedEvent;
import org.springframework.context.ApplicationListener;

/**
 * Fixe la zone par défaut de la JVM à UTC au démarrage, avant la création du contexte,
 * sans dépendre d'un profil ni d'une propriété. Enregistré dans META-INF/spring.factories.
 */
public class DefaultTimeZoneLock implements ApplicationListener<ApplicationEnvironmentPreparedEvent> {

    @Override
    public void onApplicationEvent(ApplicationEnvironmentPreparedEvent event) {
        ClockConfig.lockDefaultTimeZoneToUtc();
    }
}
