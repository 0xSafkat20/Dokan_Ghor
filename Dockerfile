FROM node:22-alpine AS web
WORKDIR /web
COPY apps/web/ ./
RUN npm install --no-audit --no-fund && npm run build

FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /api
COPY apps/api/ ./
COPY --from=web /web/dist/ src/main/resources/static/
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=api /api/target/dokan_ghor.jar app.jar
USER 10001
EXPOSE 8080
ENTRYPOINT ["java","-jar","app.jar"]
