FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

COPY src ./src
RUN ./mvnw -B -q package -DskipTests && cp target/*.jar app.jar

FROM flyway/flyway:12-alpine AS migrate
COPY src/main/resources/db/migration /flyway/sql
CMD ["migrate"]

FROM eclipse-temurin:21-jre-alpine AS runtime
RUN addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY --from=build --chown=app:app /app/app.jar app.jar
USER app

ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"

EXPOSE 8080 8081
HEALTHCHECK --interval=10s --timeout=3s --start-period=40s \
  CMD wget -qO- http://localhost:8080/livez || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]