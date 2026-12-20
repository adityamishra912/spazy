package com.spazy.api.controller;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Locale;
import java.util.Map;
@RestController @RequestMapping("/api/check")
public class AvailabilityController {
 @PostMapping("/email") public Map<String,Object> checkEmail(@Valid @RequestBody EmailCheck r){ String email=r.email().trim().toLowerCase(Locale.ROOT); if(!email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Enter a valid email address."); return Map.of("available",true,"message","Syntax valid; database uniqueness check is not wired yet."); }
 @PostMapping("/username") public Map<String,Object> checkUsername(@Valid @RequestBody UsernameCheck r){ return Map.of("available",true,"message","Username format valid; database uniqueness check is not wired yet."); }
 public record EmailCheck(@NotBlank @Email String email){}
 public record UsernameCheck(@NotBlank @Size(min=3,max=24) @Pattern(regexp="^[a-zA-Z0-9_.]+$") String username){}
}
