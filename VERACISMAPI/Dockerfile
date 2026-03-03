# Stage 1: Base runtime image
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 80
EXPOSE 443

# Stage 2: Build image
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src

# Copy csproj and restore dependencies
COPY ["VERACISMAPI.csproj", "./"]
RUN dotnet restore "VERACISMAPI.csproj"

# Copy remaining source code
COPY . .

# Build the application
RUN dotnet build "VERACISMAPI.csproj" -c $BUILD_CONFIGURATION -o /app/build

# Stage 3: Publish
FROM build AS publish
ARG BUILD_CONFIGURATION=Release
RUN dotnet publish "VERACISMAPI.csproj" -c $BUILD_CONFIGURATION -o /app/publish /p:UseAppHost=false

# Stage 4: Final runtime image
FROM base AS final
WORKDIR /app

# Install YARA for malware detection and curl for health checks
RUN apt-get update && apt-get install -y \
    yara \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy published application
COPY --from=publish /app/publish .

# Create directories
RUN mkdir -p /app/yara-rules /app/certs /tmp/clamav_tmp && \
    chmod 777 /tmp/clamav_tmp && \
    chmod 755 /app/certs

# Health check (supports both HTTP and HTTPS)
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD curl --fail --insecure https://localhost/health || curl --fail http://localhost/health || exit 1

# Environment variables will be set by docker-compose
# ASPNETCORE_URLS will be set to support both HTTP and HTTPS
# Certificate path and password will be set by docker-compose

# Run the application
ENTRYPOINT ["dotnet", "VERACISMAPI.dll"]
