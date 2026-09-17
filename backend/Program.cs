using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

// Environment Variable or AppSettings Resolution
var jwtSecret = Environment.GetEnvironmentVariable("JWT_SECRET") 
                ?? builder.Configuration["JwtSettings:Secret"] 
                ?? "SuperSecretKeyForJWTTokenGenerationMinimum32CharsLong!";

var rawDbUrl = Environment.GetEnvironmentVariable("DATABASE_URL") 
               ?? builder.Configuration.GetConnectionString("DefaultConnection") 
               ?? "Host=localhost;Port=5432;Database=userauthdb;Username=postgres;Password=postgres";

string connectionString = ParseConnectionString(rawDbUrl);

// Enable CORS for frontend cross-origin requests
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var key = Encoding.UTF8.GetBytes(jwtSecret);

// Add JWT Authentication & Authorization
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(key),
        ValidateIssuer = false,
        ValidateAudience = false,
        ClockSkew = TimeSpan.Zero
    };
});

builder.Services.AddAuthorization();

var app = builder.Build();

app.UseCors("AllowAll");
app.UseAuthentication();
app.UseAuthorization();

// -------------------------------------------------------------
// ENDPOINTS
// -------------------------------------------------------------

// POST /api/register
app.MapPost("/api/register", async (RegisterRequest req) =>
{
    if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
    {
        return Results.BadRequest(new { message = "Email and password are required." });
    }

    if (!req.Email.Contains("@"))
    {
        return Results.BadRequest(new { message = "Invalid email format." });
    }

    try
    {
        await using var conn = new NpgsqlConnection(connectionString);
        await conn.OpenAsync();

        // Check if user with given email already exists
        await using (var checkCmd = new NpgsqlCommand("SELECT COUNT(1) FROM users WHERE LOWER(email) = LOWER(@email)", conn))
        {
            checkCmd.Parameters.AddWithValue("email", req.Email.Trim());
            var count = Convert.ToInt64(await checkCmd.ExecuteScalarAsync());
            if (count > 0)
            {
                return Results.BadRequest(new { message = "Email is already registered." });
            }
        }

        // Hash password using BCrypt
        string passwordHash = BCrypt.Net.BCrypt.HashPassword(req.Password);

        // Insert new user into database
        await using (var insertCmd = new NpgsqlCommand("INSERT INTO users (email, password_hash) VALUES (@email, @hash)", conn))
        {
            insertCmd.Parameters.AddWithValue("email", req.Email.Trim().ToLowerInvariant());
            insertCmd.Parameters.AddWithValue("hash", passwordHash);
            await insertCmd.ExecuteNonQueryAsync();
        }

        return Results.Ok(new { message = "User registered successfully! You can now log in." });
    }
    catch (Exception ex)
    {
        return Results.Problem(detail: ex.Message, statusCode: 500);
    }
});

// POST /api/login
app.MapPost("/api/login", async (LoginRequest req) =>
{
    if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
    {
        return Results.BadRequest(new { message = "Email and password are required." });
    }

    try
    {
        await using var conn = new NpgsqlConnection(connectionString);
        await conn.OpenAsync();

        int userId = 0;
        string? storedHash = null;
        string email = req.Email.Trim().ToLowerInvariant();

        await using (var cmd = new NpgsqlCommand("SELECT id, password_hash FROM users WHERE LOWER(email) = LOWER(@email)", conn))
        {
            cmd.Parameters.AddWithValue("email", email);
            await using var reader = await cmd.ExecuteReaderAsync();
            if (await reader.ReadAsync())
            {
                userId = reader.GetInt32(0);
                storedHash = reader.GetString(1);
            }
        }

        if (storedHash == null || !BCrypt.Net.BCrypt.Verify(req.Password, storedHash))
        {
            return Results.BadRequest(new { message = "Invalid email or password." });
        }

        // Generate JWT Token with ClaimTypes.NameIdentifier and ClaimTypes.Email (2 hour expiry)
        var tokenHandler = new JwtSecurityTokenHandler();
        var tokenDescriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
                new Claim(ClaimTypes.Email, email)
            }),
            Expires = DateTime.UtcNow.AddHours(2),
            SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(key), SecurityAlgorithms.HmacSha256Signature)
        };

        var token = tokenHandler.CreateToken(tokenDescriptor);
        var tokenString = tokenHandler.WriteToken(token);

        return Results.Ok(new
        {
            message = "Login successful.",
            token = tokenString,
            email = email
        });
    }
    catch (Exception ex)
    {
        return Results.Problem(detail: ex.Message, statusCode: 500);
    }
});

// GET /api/protected-data
app.MapGet("/api/protected-data", [Authorize] () =>
{
    return Results.Ok(new
    {
        secretMessage = "Authorized access to protected data!"
    });
});

app.Run();

// -------------------------------------------------------------
// HELPER FUNCTIONS & MODELS
// -------------------------------------------------------------

static string ParseConnectionString(string rawUrl)
{
    if (rawUrl.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) || 
        rawUrl.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
    {
        var uri = new Uri(rawUrl);
        var userInfo = uri.UserInfo.Split(':');
        var user = userInfo.Length > 0 ? Uri.UnescapeDataString(userInfo[0]) : "";
        var pass = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : "";
        var host = uri.Host;
        var port = uri.Port > 0 ? uri.Port : 5432;
        var db = uri.AbsolutePath.TrimStart('/');
        return $"Host={host};Port={port};Database={db};Username={user};Password={pass};SSL Mode=Prefer;Trust Server Certificate=true";
    }

    return rawUrl;
}

public record RegisterRequest(string Email, string Password);
public record LoginRequest(string Email, string Password);
