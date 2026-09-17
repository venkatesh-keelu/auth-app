# Root Dockerfile for Render Deployment

# Build Stage
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy backend project file and restore dependencies
COPY ["backend/AuthApi.csproj", "backend/"]
RUN dotnet restore "backend/AuthApi.csproj"

# Copy full backend source code and publish Release artifact
COPY backend/ backend/
RUN dotnet publish "backend/AuthApi.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Runtime Stage
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080

COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "AuthApi.dll"]
