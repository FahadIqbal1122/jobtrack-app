FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

COPY src ./src
RUN ./mvnw -B -q package -DskipTests && cp target/*.jar app.jar

FROM flyway/flyway:12-alpine AS migrate
COPY src/main/resources/db/migration /flyway/migrations
ENV FLYWAY_LOCATIONS=filesystem:/flyway/migrations
CMD ["migrate"]

FROM eclipse-temurin:21-jre-alpine AS runtime
RUN addgroup -S -g 10001 app && adduser -S -u 10001 -G app app
WORKDIR /app
COPY --from=build --chown=10001:10001 /app/app.jar app.jar
USER 10001:10001

ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"

EXPOSE 8080 8081
HEALTHCHECK --interval=10s --timeout=3s --start-period=40s \
  CMD ["wget", "-qO-", "http://127.0.0.1:8080/livez"]

ENTRYPOINT ["java", "-jar", "/app/app.jar"]