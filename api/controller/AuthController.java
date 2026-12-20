package com.spazy.api.controller;
import com.spazy.api.model.AuthMode;
import com.spazy.api.model.User;
import com.spazy.api.repository.UserRepository;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.*;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;
import java.util.regex.Pattern;

@RestController @RequestMapping("/api/auth")
public class AuthController {
 private final UserRepository users; private final PasswordEncoder passwords; private final SecurityContextRepository contexts;
 public AuthController(UserRepository u,PasswordEncoder p,SecurityContextRepository c){users=u;passwords=p;contexts=c;}
 @PostMapping("/signup") @Transactional public UserResponse signup(@Valid @RequestBody SignupRequest b,HttpServletRequest req,HttpServletResponse res){
  String email=b.email().trim().toLowerCase(Locale.ROOT),username=b.username().trim();validatePassword(b.password());
  if(users.existsByEmailIgnoreCase(email))throw new ResponseStatusException(HttpStatus.CONFLICT,"This email is already registered.");
  if(users.existsByUsernameIgnoreCase(username))throw new ResponseStatusException(HttpStatus.CONFLICT,"This username is already taken.");
  User u=new User();u.setName(b.name().trim());u.setUsername(username);u.setEmail(email);u.setPasswordHash(passwords.encode(b.password()));u.setAuthMode(AuthMode.EMAIL);
  try{users.saveAndFlush(u);}catch(DataIntegrityViolationException e){throw new ResponseStatusException(HttpStatus.CONFLICT,"Email or username is already in use.");}
  authenticate(email,req,res);return UserResponse.from(u);
 }
 @PostMapping("/login") @Transactional(readOnly=true) public UserResponse login(@Valid @RequestBody LoginRequest b,HttpServletRequest req,HttpServletResponse res){
  User u=users.findByEmailIgnoreCase(b.email().trim()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid email or password."));
  if(u.getPasswordHash()==null||!passwords.matches(b.password(),u.getPasswordHash()))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid email or password.");
  authenticate(u.getEmail(),req,res);return UserResponse.from(u);
 }
 @GetMapping("/csrf") public Map<String,String> csrf(CsrfToken token){return Map.of("token",token.getToken());}
 @GetMapping("/me") public UserResponse me(){User u=users.findByEmailIgnoreCase(currentEmail()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED));return UserResponse.from(u);}
 @GetMapping("/google/pending") public Map<String,String> pending(HttpServletRequest req){
  Object v=req.getSession(false)==null?null:req.getSession(false).getAttribute("GOOGLE_PENDING");
  if(!(v instanceof Map<?,?> m))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"No Google signup is pending.");
  return Map.of("email",String.valueOf(m.get("email")),"name",String.valueOf(m.get("name")));
 }
 @PostMapping("/google/complete") @Transactional public UserResponse complete(@Valid @RequestBody GoogleComplete b,HttpServletRequest req,HttpServletResponse res){
  HttpSession s=req.getSession(false);Object v=s==null?null:s.getAttribute("GOOGLE_PENDING");
  if(!(v instanceof Map<?,?> m))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Google signup session expired. Please try again.");
  String email=String.valueOf(m.get("email")),username=b.username().trim();
  if(users.existsByEmailIgnoreCase(email))throw new ResponseStatusException(HttpStatus.CONFLICT,"This email is already registered. Log in instead.");
  if(users.existsByUsernameIgnoreCase(username))throw new ResponseStatusException(HttpStatus.CONFLICT,"This username is already taken.");
  User u=new User();u.setEmail(email);u.setName(String.valueOf(m.get("name")));u.setUsername(username);u.setAuthMode(AuthMode.GOOGLE);
  String avatar=String.valueOf(m.get("avatarUrl"));u.setAvatarUrl(avatar.isBlank()?null:avatar);
  try{users.saveAndFlush(u);}catch(DataIntegrityViolationException e){throw new ResponseStatusException(HttpStatus.CONFLICT,"Email or username is already in use.");}
  s.removeAttribute("GOOGLE_PENDING");authenticate(email,req,res);return UserResponse.from(u);
 }
 @PostMapping("/logout") @ResponseStatus(HttpStatus.NO_CONTENT) public void logout(HttpServletRequest req){HttpSession s=req.getSession(false);if(s!=null)s.invalidate();SecurityContextHolder.clearContext();}
 private void authenticate(String email,HttpServletRequest req,HttpServletResponse res){
  req.getSession(true);req.changeSessionId();var a=new UsernamePasswordAuthenticationToken(email,null,List.of(new SimpleGrantedAuthority("ROLE_USER")));
  SecurityContext c=SecurityContextHolder.createEmptyContext();c.setAuthentication(a);SecurityContextHolder.setContext(c);contexts.saveContext(c,req,res);
 }
 private String currentEmail(){var a=SecurityContextHolder.getContext().getAuthentication();if(a==null||!a.isAuthenticated())throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
  if(a.getPrincipal() instanceof String e)return e;if(a.getPrincipal() instanceof OAuth2User g){String e=g.getAttribute("email");if(e!=null)return e;}throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);}
 private static void validatePassword(String p){if(p.length()<7||!Pattern.compile("[A-Z]").matcher(p).find()||!Pattern.compile("[a-z]").matcher(p).find()||!Pattern.compile("[0-9]").matcher(p).find())throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Password must be at least 7 characters and include uppercase, lowercase and a number.");}
 
public record SignupRequest(
    @NotBlank
    @Email
    @Size(max = 320)
    String email,

    @NotBlank
    @Size(min = 7, max = 100)
    String password,

    @NotBlank
    @Size(min = 1, max = 80)
    String name,

    @NotBlank
    @Size(min = 3, max = 24)
    @jakarta.validation.constraints.Pattern(
        regexp = "^[a-zA-Z0-9_.]+$"
    )
    String username
) {}
 
 public record LoginRequest(@NotBlank @Email String email,@NotBlank String password){}

 public record GoogleComplete(
    @NotBlank
    @Size(min = 3, max = 24)
    @jakarta.validation.constraints.Pattern(
        regexp = "^[a-zA-Z0-9_.]+$"
    )
    String username
) {}
 
 public record UserResponse(String id,String name,String username,String email,String avatarUrl,String authMode){static UserResponse from(User u){return new UserResponse(u.getId().toString(),u.getName(),u.getUsername(),u.getEmail(),u.getAvatarUrl(),u.getAuthMode().name());}}
}