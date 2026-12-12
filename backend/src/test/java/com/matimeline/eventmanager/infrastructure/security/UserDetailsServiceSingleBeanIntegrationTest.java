package com.matimeline.eventmanager.infrastructure.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.security.core.userdetails.UserDetailsService;

import com.matimeline.eventmanager.support.AbstractPostgresIntegrationTest;

/**
 * Issue #896: the context must expose a single UserDetailsService bean, otherwise
 * Spring Security logs "Found 2 UserDetailsService beans" and skips its default wiring.
 */
@SpringBootTest
class UserDetailsServiceSingleBeanIntegrationTest extends AbstractPostgresIntegrationTest {

    @Autowired
    private ApplicationContext applicationContext;

    @Test
    void contextExposesExactlyOneUserDetailsServiceBean() {
        Map<String, UserDetailsService> beans = applicationContext.getBeansOfType(UserDetailsService.class);

        assertThat(beans)
                .as("UserDetailsService beans found: %s", beans.keySet())
                .hasSize(1);
    }
}
