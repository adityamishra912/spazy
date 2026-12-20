package com.spazy.api.controller;
import com.spazy.api.repository.UserRepository;import jakarta.validation.Valid;import jakarta.validation.constraints.*;import org.springframework.web.bind.annotation.*;import java.util.*;
@RestController @RequestMapping("/api/check") public class AvailabilityController{
 private final UserRepository users;public AvailabilityController(UserRepository u){users=u;}
 @PostMapping("/email") public Map<String,Object> email(@Valid @RequestBody EmailCheck r){boolean ok=!users.existsByEmailIgnoreCase(r.email().trim());return Map.of("available",ok,"message",ok?"Email is available.":"This email is already registered.");}
 @PostMapping("/username") public Map<String,Object> username(@Valid @RequestBody UsernameCheck r){boolean ok=!users.existsByUsernameIgnoreCase(r.username().trim());return Map.of("available",ok,"message",ok?"Username is available.":"This username is already taken.");}
 public record EmailCheck(@NotBlank @Email @Size(max=320) String email){} public record UsernameCheck(@NotBlank @Size(min=3,max=24) @Pattern(regexp="^[a-zA-Z0-9_.]+$") String username){}
}