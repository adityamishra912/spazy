package com.spazy.api.repository;
import com.spazy.api.model.User;import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface UserRepository extends JpaRepository<User,UUID>{boolean existsByEmailIgnoreCase(String email);boolean existsByUsernameIgnoreCase(String username);Optional<User> findByEmailIgnoreCase(String email);}