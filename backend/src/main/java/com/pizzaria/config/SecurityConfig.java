package com.pizzaria.config;

import com.pizzaria.entity.Perfil;
import com.pizzaria.service.JwtService;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.access.hierarchicalroles.RoleHierarchy;
import org.springframework.security.access.hierarchicalroles.RoleHierarchyImpl;
import org.springframework.beans.factory.annotation.Value;
import java.util.List;
import org.springframework.security.config.Customizer;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableMethodSecurity
@EnableConfigurationProperties(JwtProperties.class)
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public RoleHierarchy roleHierarchy() {
        return RoleHierarchyImpl.withDefaultRolePrefix()
                .role(Perfil.ADMIN.name()).implies(Perfil.GARCOM.name(), Perfil.COZINHA.name(), Perfil.DELIVERY.name(),
                        Perfil.CLIENTE.name())
                .build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${cors.origens-permitidas:https://pedepizza.app,https://www.pedepizza.app,https://ipconfig.gestor.pedepizza.app,https://pizza-order-system.pages.dev,http://localhost:4200,http://localhost:4201}") List<String> origens) {
        CorsConfiguration configuracao = new CorsConfiguration();
        configuracao.setAllowedOrigins(origens);
        configuracao.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuracao.setAllowedHeaders(List.of("*"));
        UrlBasedCorsConfigurationSource fonte = new UrlBasedCorsConfigurationSource();
        fonte.registerCorsConfiguration("/**", configuracao);
        return fonte;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, JwtService jwtService) throws Exception {
        return http
                .cors(Customizer.withDefaults())
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(requisicoes -> requisicoes
                        // Página de erro do Spring: sem isso, um 404 vira 401 e derruba a sessão no site.
                        .requestMatchers("/error").permitAll()
                        .requestMatchers(HttpMethod.POST, "/auth/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/produtos").permitAll()
                        .requestMatchers(HttpMethod.GET, "/tempos-delivery").permitAll()
                        .requestMatchers(HttpMethod.GET, "/promocoes/ativas").permitAll()
                        .requestMatchers(HttpMethod.GET, "/funcionamento").permitAll()
                        .requestMatchers(HttpMethod.GET, "/pizzaria").permitAll()
                        .requestMatchers(HttpMethod.PUT, "/pizzaria").hasRole(Perfil.ADMIN.name())
                        .requestMatchers(HttpMethod.PUT, "/funcionamento", "/funcionamento/horario").hasRole(Perfil.ADMIN.name())
                        .requestMatchers("/promocoes", "/promocoes/**").hasRole(Perfil.ADMIN.name())
                        .requestMatchers(HttpMethod.GET, "/vitrine/fotos", "/vitrine/fotos/*").permitAll()
                        .requestMatchers("/vitrine/**").hasRole(Perfil.ADMIN.name())
                        .requestMatchers(HttpMethod.PUT, "/tempos-delivery").hasRole(Perfil.ADMIN.name())
                        .requestMatchers("/ws/**", "/ws-stomp", "/ws-stomp/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/mesas").hasRole(Perfil.GARCOM.name())
                        .requestMatchers(HttpMethod.POST, "/mesas").hasRole(Perfil.ADMIN.name())
                        .requestMatchers(HttpMethod.PATCH, "/mesas/*/ativa").hasRole(Perfil.ADMIN.name())
                        .requestMatchers(HttpMethod.DELETE, "/mesas/*").hasRole(Perfil.ADMIN.name())
                        .requestMatchers(HttpMethod.DELETE, "/push/inscricoes").permitAll()
                        .requestMatchers("/push/**").hasRole(Perfil.GARCOM.name())
                        .requestMatchers("/caixa/**").hasRole(Perfil.ADMIN.name())
                        .requestMatchers("/equipe/**").hasRole(Perfil.ADMIN.name())
                        .requestMatchers(HttpMethod.POST, "/produtos").hasRole(Perfil.ADMIN.name())
                        .requestMatchers(HttpMethod.PUT, "/produtos/*").hasRole(Perfil.ADMIN.name())
                        .requestMatchers(HttpMethod.PATCH, "/produtos/*/disponibilidade").hasRole(Perfil.ADMIN.name())
                        .requestMatchers(HttpMethod.POST, "/comandas").hasRole(Perfil.GARCOM.name())
                        .requestMatchers(HttpMethod.GET, "/comandas/*").hasRole(Perfil.GARCOM.name())
                        .requestMatchers(HttpMethod.POST, "/comandas/*/pedidos").hasRole(Perfil.GARCOM.name())
                        .requestMatchers(HttpMethod.GET, "/pedidos/fila").hasRole(Perfil.COZINHA.name())
                        .requestMatchers(HttpMethod.GET, "/pedidos/prontos").hasRole(Perfil.GARCOM.name())
                        .requestMatchers(HttpMethod.GET, "/pedidos/historico").hasRole(Perfil.ADMIN.name())
                        .requestMatchers(HttpMethod.PATCH, "/pedidos/*/status")
                        .hasAnyRole(Perfil.COZINHA.name(), Perfil.GARCOM.name())
                        .requestMatchers(HttpMethod.PATCH, "/pedidos/*/entregue").hasRole(Perfil.GARCOM.name())
                        .requestMatchers(HttpMethod.PATCH, "/entrega/pedidos/*/entregue")
                        .hasAnyRole(Perfil.COZINHA.name(), Perfil.DELIVERY.name())
                        .requestMatchers("/entregas/**").hasRole(Perfil.DELIVERY.name())
                        .requestMatchers("/entrega/**").hasRole(Perfil.CLIENTE.name())
                        .requestMatchers(HttpMethod.PATCH, "/comandas/*/fechar").hasRole(Perfil.GARCOM.name())
                        .requestMatchers(HttpMethod.POST, "/comprovantes/*/imprimir")
                        .hasAnyRole(Perfil.GARCOM.name(), Perfil.ADMIN.name())
                        .anyRequest().authenticated())
                .exceptionHandling(erros -> erros
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
                .addFilterBefore(new JwtAuthenticationFilter(jwtService), UsernamePasswordAuthenticationFilter.class)
                .build();
    }
}
