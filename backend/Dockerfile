# Stage 1: Build the Spring Boot application
FROM maven:3.9-eclipse-temurin-25 AS build

WORKDIR /app

# Copy Maven configuration and source code
COPY pom.xml .
COPY src ./src

# Build the executable Spring Boot JAR
RUN mvn -B clean package -DskipTests


# Stage 2: Run the application
FROM eclipse-temurin:25-jre

WORKDIR /app

# Copy the generated JAR
COPY --from=build /app/target/*.jar app.jar

# Vercel Container Runtime default HTTP port
EXPOSE 80

# Start Spring Boot on Vercel's assigned port
CMD ["sh", "-c", "exec java -Dserver.port=${PORT:-80} -jar /app/app.jar"]