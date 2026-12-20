package com.spazy.api;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.logging.Level;
import java.util.logging.Logger;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
@SpringBootApplication
public class SpazyApplication {
 private static final Logger LOGGER=Logger.getLogger(SpazyApplication.class.getName());

 public static void main(String[] args) {
  loadDotEnv();
  SpringApplication.run(SpazyApplication.class, args);
 }

 private static void loadDotEnv() {
  Path envFile=Path.of(".env");
  if(!Files.isRegularFile(envFile)) return;
  try {
   List<String> lines=Files.readAllLines(envFile);
   for(String line:lines){
    String entry=line.trim();
    if(entry.isEmpty()||entry.startsWith("#")||!entry.contains("=")) continue;
    int separator=entry.indexOf('=');
    String key=entry.substring(0,separator).trim();
    String value=entry.substring(separator+1).trim();
    if(key.isEmpty()||value.isEmpty()) continue;
    if(System.getProperty(key)==null && System.getenv(key)==null) {
     System.setProperty(key,value);
    }
   }
   configureGoogleOAuth(lines);
   if(!isUsableDbUrl(System.getenv("DB_URL")) && System.getProperty("DB_URL")==null){
    String envUrl=findDotEnvValue(lines,"DB_URL");
    if(envUrl!=null) System.setProperty("DB_URL",envUrl);
   }
  } catch(java.io.IOException exception) {
   LOGGER.log(Level.WARNING,"Could not read backend/.env",exception);
  }
 }

 private static void configureGoogleOAuth(List<String> lines){
   String clientId=effectiveValue("GOOGLE_CLIENT_ID",lines);
   String clientSecret=effectiveValue("GOOGLE_CLIENT_SECRET",lines);
   if(clientId.isEmpty()||clientSecret.isEmpty()) return;
   System.setProperty("spring.security.oauth2.client.registration.google.client-id",clientId);
   System.setProperty("spring.security.oauth2.client.registration.google.client-secret",clientSecret);
   String redirectUri=effectiveValue("GOOGLE_REDIRECT_URI",lines);
   if(!redirectUri.isEmpty()){
    System.setProperty("spring.security.oauth2.client.registration.google.redirect-uri",redirectUri);
   }
  }

  private static String effectiveValue(String key,List<String> lines){
   String systemValue=System.getProperty(key);
   if(systemValue!=null&&!systemValue.isBlank()) return systemValue.trim();
   String environmentValue=System.getenv(key);
   if(environmentValue!=null&&!environmentValue.isBlank()) return environmentValue.trim();
   String dotEnvValue=findDotEnvValue(lines,key);
   return dotEnvValue==null||dotEnvValue.isBlank()?"":dotEnvValue.trim();
  }
 private static boolean isUsableDbUrl(String url){
  if(url==null||!url.startsWith("jdbc:postgresql://")) return false;
  int slash=url.indexOf('/',"jdbc:postgresql://".length());
  String authority=slash<0?url.substring("jdbc:postgresql://".length()):
   url.substring("jdbc:postgresql://".length(),slash);
  return !authority.contains("@");
 }

 private static String findDotEnvValue(List<String> lines,String expectedKey){
  for(String line:lines){
   String entry=line.trim();
   if(entry.startsWith("#")||!entry.contains("=")) continue;
   int separator=entry.indexOf('=');
   if(expectedKey.equals(entry.substring(0,separator).trim())){
    return entry.substring(separator+1).trim();
   }
  }
  return null;
 }
}
