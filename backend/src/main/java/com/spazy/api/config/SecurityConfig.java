package com.spazy.api.config;
import com.spazy.api.service.GoogleOAuthSuccessHandler;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.context.*;
import org.springframework.web.cors.*;
import java.util.List;
@Configuration @EnableWebSecurity public class SecurityConfig {
 @Value("${app.cors.allowed-origin}") private String origin;
 @Value("${GOOGLE_CLIENT_ID:}") private String googleClientId;
 @Value("${GOOGLE_CLIENT_SECRET:}") private String googleClientSecret;
 @Bean SecurityFilterChain securityFilterChain(HttpSecurity h,GoogleOAuthSuccessHandler handler)throws Exception{
  HttpSecurity configured=h.cors(Customizer.withDefaults())
   .csrf(c->c.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse()).csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
   .authorizeHttpRequests(a->a.requestMatchers("/api/health","/api/check/**","/api/auth/signup","/api/auth/login","/api/auth/csrf","/api/auth/google/pending","/api/auth/google/complete","/oauth2/**","/login/oauth2/**").permitAll().requestMatchers(HttpMethod.OPTIONS,"/**").permitAll().anyRequest().authenticated())
   .logout(l->l.disable()).httpBasic(b->b.disable()).formLogin(f->f.disable());
  if(!googleClientId.isBlank()&&!googleClientSecret.isBlank()){
   configured.oauth2Login(o->o.successHandler(handler));
  }
  return configured.build();
 }
 @Bean SecurityContextRepository securityContextRepository(){return new HttpSessionSecurityContextRepository();}
 @Bean PasswordEncoder passwordEncoder(){return new BCryptPasswordEncoder(12);}
 @Bean CorsConfigurationSource corsConfigurationSource(){CorsConfiguration c=new CorsConfiguration();c.setAllowedOrigins(List.of(origin));c.setAllowedMethods(List.of("GET","POST","PUT","PATCH","DELETE","OPTIONS"));c.setAllowedHeaders(List.of("Content-Type","X-XSRF-TOKEN","X-Requested-With"));c.setAllowCredentials(true);UrlBasedCorsConfigurationSource s=new UrlBasedCorsConfigurationSource();s.registerCorsConfiguration("/**",c);return s;}
}