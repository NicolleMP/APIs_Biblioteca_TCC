FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

COPY target/biblioteca_api-1.0-SNAPSHOT.jar app.jar

# Expõe as portas de comunicação
# 8080: REST, GraphQl e SOAP
# 9090: gRPC
EXPOSE 8080 9090

# Comando para iniciar a aplicaçao com otimização da JVM
ENTRYPOINT ["java", "-XX:+UseG1GC", "-Xms128m", "-Xmx256m", "-jar", "app.jar"]