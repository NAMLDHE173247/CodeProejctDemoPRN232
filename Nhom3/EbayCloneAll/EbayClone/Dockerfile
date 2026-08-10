# Stage 1: Build
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy file .csproj từ thư mục con EbayClone vào đúng cấu trúc
COPY ["EbayClone/EbayClone.csproj", "EbayClone/"]
RUN dotnet restore "EbayClone/EbayClone.csproj"

# Copy TOÀN BỘ thư mục gốc (bao gồm cả thư mục EbayClone) vào /src
COPY . .

# Chuyển vào thư mục chứa file csproj để build
WORKDIR "/src/EbayClone"
RUN dotnet build "EbayClone.csproj" -c Release -o /app/build

# Stage 2: Publish
FROM build AS publish
RUN dotnet publish "EbayClone.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Stage 3: Final
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=publish /app/publish .

# Biến môi trường
ENV ASPNETCORE_ENVIRONMENT=Development
ENV ASPNETCORE_URLS=http://+:8080

ENTRYPOINT ["dotnet", "EbayClone.dll"]