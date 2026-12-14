# ---- Stage 1: build — compile the Spring Boot jar with the full JDK + Maven ----
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app

# Dependencies first: this layer stays cached until pom.xml changes
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

# Source last (changes most often); tests run in CI, not here
COPY src ./src
RUN ./mvnw -B -q package -DskipTests && cp target/*.jar app.jar

# ---- Stage 2: migrate — Flyway CLI + our SQL; runs once per deploy, then exits ----
FROM flyway/flyway:12-alpine AS migrate
COPY src/main/resources/db/migration /flyway/migrations
ENV FLYWAY_LOCATIONS=filesystem:/flyway/migrations
CMD ["migrate"]

# ---- Stage 3: runtime — JRE + jar only; this is the image that ships ----
FROM eclipse-temurin:21-jre-alpine AS runtime
# Numeric non-root user so Kubernetes runAsNonRoot can verify it
RUN apk upgrade --no-cache \
 && addgroup -S -g 10001 app && adduser -S -u 10001 -G app app
WORKDIR /app
COPY --from=build --chown=10001:10001 /app/app.jar app.jar
USER 10001:10001

# Heap sized from the container memory limit; crash cleanly on OOM
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"

# 8080 = API, 8081 = actuator/metrics
EXPOSE 8080 8081
HEALTHCHECK --interval=10s --timeout=3s --start-period=40s \
  CMD ["wget", "-qO-", "http://127.0.0.1:8080/livez"]

# Exec form: java is PID 1 and gets SIGTERM → graceful shutdown
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
