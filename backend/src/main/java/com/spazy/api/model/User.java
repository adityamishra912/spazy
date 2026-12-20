package com.spazy.api.model;
import jakarta.persistence.*;import java.time.Instant;import java.util.UUID;
@Entity @Table(name="users") public class User{
 @Id @GeneratedValue(strategy=GenerationType.UUID) private UUID id;
 @Column(nullable=false,length=80) private String name;
 @Column(nullable=false,length=24,unique=true) private String username;
 @Column(nullable=false,length=320,unique=true) private String email;
 @Column(name="password_hash") private String passwordHash;
 @Enumerated(EnumType.STRING) @Column(name="auth_mode",nullable=false,length=16) private AuthMode authMode;
 @Column(name="avatar_url") private String avatarUrl;@Column(length=280) private String bio;
 @Column(name="created_at",nullable=false,updatable=false) private Instant createdAt;
 @Column(name="updated_at",nullable=false) private Instant updatedAt;
 @PrePersist void created(){Instant n=Instant.now();createdAt=n;updatedAt=n;}@PreUpdate void updated(){updatedAt=Instant.now();}
 public UUID getId(){return id;}public String getName(){return name;}public void setName(String v){name=v;}public String getUsername(){return username;}public void setUsername(String v){username=v;}public String getEmail(){return email;}public void setEmail(String v){email=v;}public String getPasswordHash(){return passwordHash;}public void setPasswordHash(String v){passwordHash=v;}public AuthMode getAuthMode(){return authMode;}public void setAuthMode(AuthMode v){authMode=v;}public String getAvatarUrl(){return avatarUrl;}public void setAvatarUrl(String v){avatarUrl=v;}
}