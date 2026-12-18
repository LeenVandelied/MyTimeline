package com.matimeline.eventmanager.infrastructure.config;

import org.springframework.boot.context.event.ApplicationEnvironmentPreparedEvent;
import org.springframework.context.ApplicationListener;

/**
 * Squelette inerte : fixera la zone par défaut de la JVM à UTC au démarrage, avant la
 * création du contexte. Enregistré dans META-INF/spring.factories.
 */
public class DefaultTimeZoneLock implements ApplicationListener<ApplicationEnvironmentPreparedEvent> {

    @Override
    public void onApplicationEvent(ApplicationEnvironmentPreparedEvent event) {
    }
}
