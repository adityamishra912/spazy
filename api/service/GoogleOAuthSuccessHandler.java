package com.spazy.api.service;
import com.spazy.api.repository.UserRepository;
import jakarta.servlet.http.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;
import java.io.IOException;import java.util.Map;
@Component public class GoogleOAuthSuccessHandler implements AuthenticationSuccessHandler{
 private final UserRepository users;private final SecurityContextRepository contexts;
 @Value("${app.frontend-url}") private String frontend;
 public GoogleOAuthSuccessHandler(UserRepository u,SecurityContextRepository c){users=u;contexts=c;}
 @Override public void onAuthenticationSuccess(HttpServletRequest req,HttpServletResponse res,Authentication auth)throws IOException{
  OAuth2User g=(OAuth2User)auth.getPrincipal();String email=g.getAttribute("email");
  if(email==null||!Boolean.TRUE.equals(g.getAttribute("email_verified"))){if(req.getSession(false)!=null)req.getSession(false).invalidate();res.sendRedirect(frontend+"/login?error=google_email_unverified");return;}
  if(users.findByEmailIgnoreCase(email).isPresent()){contexts.saveContext(org.springframework.security.core.context.SecurityContextHolder.getContext(),req,res);res.sendRedirect(frontend+"/dashboard");return;}
  req.getSession(true).setAttribute("GOOGLE_PENDING",Map.of("email",email.toLowerCase(),"name",String.valueOf(g.getAttribute("name")),"avatarUrl",g.getAttribute("picture")==null?"":String.valueOf(g.getAttribute("picture"))));
  res.sendRedirect(frontend+"/signup/google");
 }
}