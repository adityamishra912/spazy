package com.spazy.api.controller;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
@RestController @RequestMapping("/api/auth")
public class AuthController {
 @PostMapping("/signup") @ResponseStatus(HttpStatus.NOT_IMPLEMENTED) public void signup(){ throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED,"Signup persistence and sessions are not implemented yet."); }
 @PostMapping("/login") @ResponseStatus(HttpStatus.NOT_IMPLEMENTED) public void login(){ throw new ResponseStatusException(HttpStatus.NOT_IMPLEMENTED,"Login persistence and sessions are not implemented yet."); }
 @PostMapping("/logout") @ResponseStatus(HttpStatus.NO_CONTENT) public void logout(){}
}
