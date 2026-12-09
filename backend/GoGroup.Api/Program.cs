using System.Reflection;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using GoGroup.Api.Almacenamiento;
using GoGroup.Api.Common;
using GoGroup.Api.Data;
using GoGroup.Api.Data.Seed;
using GoGroup.Api.Middleware;
using GoGroup.Api.Repositories;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Security;
using GoGroup.Api.Services;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);

// ---------- Configuración y secretos ----------
// Jwt:Key, ConnectionStrings:GoGroup y Google:ClientId se guardan con `dotnet user-secrets`
// (ver README y appsettings.Development.example.json). Nunca se suben al repositorio.
var jwtSettings = builder.Configuration.GetSection(JwtSettings.Seccion).Get<JwtSettings>() ?? new JwtSettings();
if (Encoding.UTF8.GetByteCount(jwtSettings.Key) < 32)
    throw new InvalidOperationException(
        "Falta Jwt:Key o mide menos de 256 bits (32 bytes). Configúrala con: " +
        "dotnet user-secrets set \"Jwt:Key\" \"<clave-aleatoria-larga>\" --project GoGroup.Api");

var cadenaConexion = builder.Configuration.GetConnectionString("GoGroup")
    ?? throw new InvalidOperationException(
        "Falta ConnectionStrings:GoGroup. Configúrala con: dotnet user-secrets set \"ConnectionStrings:GoGroup\" \"...\" --project GoGroup.Api");

builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection(JwtSettings.Seccion));
builder.Services.Configure<GoogleSettings>(builder.Configuration.GetSection(GoogleSettings.Seccion));
builder.Services.Configure<AlmacenamientoSettings>(builder.Configuration.GetSection(AlmacenamientoSettings.Seccion));
builder.Services.Configure<DemoSettings>(builder.Configuration.GetSection(DemoSettings.Seccion));
builder.Services.Configure<SeedSettings>(builder.Configuration.GetSection(SeedSettings.Seccion));
builder.Services.Configure<MonedasSettings>(builder.Configuration.GetSection(MonedasSettings.Seccion));
builder.Services.Configure<LugaresSettings>(builder.Configuration.GetSection(LugaresSettings.Seccion));
builder.Services.Configure<AnthropicSettings>(builder.Configuration.GetSection(AnthropicSettings.Seccion));
builder.Services.Configure<PushSettings>(builder.Configuration.GetSection(PushSettings.Seccion));

// ---------- Base de datos ----------
builder.Services.AddDbContext<GoGroupDbContext>(o => o.UseSqlServer(cadenaConexion));

// ---------- Inyección de dependencias (3 capas) ----------
builder.Services.AddSingleton(TimeProvider.System);
// Security
builder.Services.AddSingleton<IPasswordHasher, PasswordHasher>();
builder.Services.AddSingleton<IJwtTokenGenerator, JwtTokenGenerator>();
builder.Services.AddSingleton<IGoogleTokenValidator, GoogleTokenValidator>();
// Repositories (únicos que tocan la BD)
builder.Services.AddScoped<IUsuarioRepository, UsuarioRepository>();
builder.Services.AddScoped<IViajeRepository, ViajeRepository>();
builder.Services.AddScoped<IMiembroViajeRepository, MiembroViajeRepository>();
builder.Services.AddScoped<IItinerarioRepository, ItinerarioRepository>();
builder.Services.AddScoped<IGastoRepository, GastoRepository>();
builder.Services.AddScoped<ICatalogoRepository, CatalogoRepository>();
builder.Services.AddScoped<IVotacionRepository, VotacionRepository>();
builder.Services.AddScoped<IAportacionRepository, AportacionRepository>();
builder.Services.AddScoped<IPaseListaRepository, PaseListaRepository>();
builder.Services.AddScoped<IAdminRepository, AdminRepository>();
builder.Services.AddScoped<IEquipajeRepository, EquipajeRepository>();
// Archivos subidos: hoy en disco; para Azure Blob Storage basta con registrar otra implementación aquí.
builder.Services.AddSingleton<IAlmacenamientoArchivos, AlmacenamientoLocal>();
// Services (reglas de negocio)
builder.Services.AddSingleton<ICodigoInvitacionGenerador, CodigoInvitacionGenerador>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUsuarioService, UsuarioService>();
builder.Services.AddScoped<IViajeService, ViajeService>();
builder.Services.AddScoped<IItinerarioService, ItinerarioService>();
builder.Services.AddScoped<IGastoService, GastoService>();
builder.Services.AddScoped<IBalanceService, BalanceService>();
builder.Services.AddScoped<ICatalogoService, CatalogoService>();
builder.Services.AddScoped<IVotacionService, VotacionService>();
builder.Services.AddScoped<IAportacionService, AportacionService>();
builder.Services.AddScoped<IPaseListaService, PaseListaService>();
builder.Services.AddScoped<IAdminService, AdminService>();
builder.Services.AddScoped<IEquipajeService, EquipajeService>();
// RF-21: el servicio es singleton para compartir la caché de 12 h entre peticiones.
builder.Services.AddHttpClient<ITiposCambioExternos, FrankfurterRepository>((sp, c) =>
    {
        c.BaseAddress = new Uri(sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<MonedasSettings>>().Value.UrlBase);
        c.Timeout = TimeSpan.FromSeconds(8); // sin internet, no hacer esperar a la app
    })
    .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { PooledConnectionLifetime = TimeSpan.FromMinutes(15) })
    .SetHandlerLifetime(Timeout.InfiniteTimeSpan);
builder.Services.AddSingleton<ITiposCambioGuardados, TiposCambioArchivoRepository>();
builder.Services.AddSingleton<IMonedaService, MonedaService>();
// RF-18: Nominatim (OpenStreetMap). Singleton para compartir la caché y la fila de 1 petición por segundo.
builder.Services.AddHttpClient<ILugaresExternos, NominatimRepository>((sp, c) =>
    {
        var l = sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<LugaresSettings>>().Value;
        c.BaseAddress = new Uri(l.UrlBase);
        c.DefaultRequestHeaders.UserAgent.ParseAdd(l.AgenteUsuario);
        c.Timeout = TimeSpan.FromSeconds(8);
    })
    .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { PooledConnectionLifetime = TimeSpan.FromMinutes(15) })
    .SetHandlerLifetime(Timeout.InfiniteTimeSpan);
builder.Services.AddSingleton<ILugarService, LugarService>();
// RF-23/RF-24: IA de Anthropic llamada solo desde el servidor (Anthropic:ApiKey en user-secrets).
builder.Services.AddSingleton<IModeloIA, AnthropicRepository>();
builder.Services.AddScoped<IUsoIARepository, UsoIARepository>();
builder.Services.AddScoped<IUsosIAService, UsosIAService>();
builder.Services.AddScoped<IItinerarioIAService, ItinerarioIAService>();
builder.Services.AddScoped<IAsistenteIAService, AsistenteIAService>();
// RF-19: avisos push con el servicio de Expo, en segundo plano (no bloquean la petición).
builder.Services.AddHttpClient<IServicioPushExterno, ExpoPushRepository>((sp, c) =>
    {
        c.BaseAddress = new Uri(sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<PushSettings>>().Value.UrlBase);
        c.Timeout = TimeSpan.FromSeconds(15);
    })
    .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { PooledConnectionLifetime = TimeSpan.FromMinutes(15) })
    .SetHandlerLifetime(Timeout.InfiniteTimeSpan);
builder.Services.AddScoped<ITokenPushRepository, TokenPushRepository>();
builder.Services.AddScoped<IPushService, PushService>();
builder.Services.AddSingleton<FilaAvisosPush>();
builder.Services.AddSingleton<IAvisosPush>(sp => sp.GetRequiredService<FilaAvisosPush>());
builder.Services.AddHostedService<EnviadorPush>();

// ---------- Controllers, JSON y errores de validación ----------
void ConfigurarJson(JsonSerializerOptions o)
{
    o.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    // "Grupal" en lugar de 1. Los números se rechazan (400): un 99 llegaba hasta la BD y daba 500.
    o.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false));
}

builder.Services.ConfigureHttpJsonOptions(o => ConfigurarJson(o.SerializerOptions));
builder.Services
    .AddControllers()
    .AddJsonOptions(o => ConfigurarJson(o.JsonSerializerOptions))
    .ConfigureApiBehaviorOptions(o =>
    {
        // Los errores de formato (atributos [Required], JSON mal formado…) también usan ApiResponse.
        o.InvalidModelStateResponseFactory = ctx =>
        {
            var (clave, entrada) = ctx.ModelState.First(e => e.Value?.Errors.Count > 0);
            var mensaje = entrada!.Errors[0].ErrorMessage;
            if (mensaje.Contains("body too large", StringComparison.OrdinalIgnoreCase))
                return new BadRequestObjectResult(ApiResponse.Fallo(CodigosError.ComprobanteInvalido, "El archivo es demasiado grande. El máximo es 5 MB."));
            if (clave.StartsWith('$') || mensaje.StartsWith("Failed to read") || string.IsNullOrWhiteSpace(mensaje) || mensaje.StartsWith("The "))
                mensaje = "El cuerpo de la petición tiene un formato inválido. Revisa los campos enviados.";
            return new BadRequestObjectResult(ApiResponse.Fallo(CodigosError.Validacion, mensaje));
        };
    });

// ---------- Autenticación JWT ----------
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false; // conservar los nombres "sub", "email", "role"
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtSettings.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.Key)),
            ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            NameClaimType = Claims.Nombre,
            RoleClaimType = Claims.Rol,
        };
        // 401 y 403 también con el formato ApiResponse.
        o.Events = new JwtBearerEvents
        {
            // RF-15: si el administrador desactiva la cuenta, su token deja de servir de inmediato
            // (sin esperar las 24 h). Es una consulta pequeña por petición (índice de la llave primaria).
            OnTokenValidated = async ctx =>
            {
                var id = ctx.Principal?.FindFirst(Claims.Id)?.Value;
                var db = ctx.HttpContext.RequestServices.GetRequiredService<GoGroupDbContext>();
                if (!int.TryParse(id, out var usuarioId) || !await db.Usuarios.AnyAsync(u => u.Id == usuarioId && u.Activo))
                    ctx.Fail("La cuenta no existe o está desactivada.");
            },
            OnChallenge = async ctx =>
            {
                ctx.HandleResponse();
                ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
                await ctx.Response.WriteAsJsonAsync(ApiResponse.Fallo(CodigosError.NoAutenticado,
                    "Necesitas iniciar sesión (token ausente, inválido o expirado)."));
            },
            OnForbidden = async ctx =>
            {
                ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
                await ctx.Response.WriteAsJsonAsync(ApiResponse.Fallo(CodigosError.SinPermiso,
                    "No tienes permiso para realizar esta acción."));
            },
        };
    });
builder.Services.AddAuthorization();
builder.Services.AgregarLimites(builder.Configuration);

// ---------- Swagger con botón "Authorize" ----------
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "GO-GROUP API",
        Version = "v1",
        Description = "API REST de GO-GROUP (semana 3): autenticación, perfil, viajes, integrantes, itinerario y notas.",
    });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Name = "Authorization",
        Description = "Pega aquí el token que devuelve /api/auth/login (sin escribir \"Bearer\").",
    });
    c.AddSecurityRequirement(doc => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference("Bearer", doc)] = [],
    });
    var xml = Path.Combine(AppContext.BaseDirectory, $"{Assembly.GetExecutingAssembly().GetName().Name}.xml");
    if (File.Exists(xml)) c.IncludeXmlComments(xml);
});

// ---------- CORS: abierto SOLO en desarrollo ----------
const string PoliticaDesarrollo = "Desarrollo";
builder.Services.AddCors(o => o.AddPolicy(PoliticaDesarrollo, p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

// ---------- Contraseña del administrador semilla (Seed:AdminPassword) ----------
using (var alcance = app.Services.CreateScope())
{
    var log = alcance.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("Semilla");
    try
    {
        var resultado = await SemillaAdministrador.AplicarAsync(
            alcance.ServiceProvider.GetRequiredService<GoGroupDbContext>(),
            alcance.ServiceProvider.GetRequiredService<IPasswordHasher>(),
            builder.Configuration.GetSection(SeedSettings.Seccion).Get<SeedSettings>()?.AdminPassword);
        switch (resultado)
        {
            case ResultadoSemillaAdmin.Actualizada:
                log.LogInformation("Contraseña del administrador semilla actualizada desde Seed:AdminPassword.");
                break;
            case ResultadoSemillaAdmin.Deshabilitada:
                log.LogWarning("El administrador semilla tenía la contraseña de la migración: se deshabilitó. Configura Seed:AdminPassword (ver README).");
                break;
            case ResultadoSemillaAdmin.PasswordDebil:
                log.LogWarning("Seed:AdminPassword es débil (mínimo 12 caracteres con letras y números); no se aplicó.");
                break;
        }
    }
    catch (Exception ex)
    {
        // Sin base de datos (por ejemplo, antes de "dotnet ef database update") la API arranca igual.
        log.LogWarning(ex, "No se pudo revisar la contraseña del administrador semilla.");
    }
}

app.UseMiddleware<ExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c => c.DocumentTitle = "GO-GROUP API");
    app.UseCors(PoliticaDesarrollo);
}
else
{
    // En producción todo viaja por HTTPS (RNF-02). En desarrollo se permite HTTP para
    // que el celular con Expo Go pueda llegar a la API por la IP local.
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseMiddleware<SoloLecturaMiddleware>(); // demo de invitado: solo consultas
app.UseAuthorization();
app.UseRateLimiter();
app.MapControllers();

app.Run();

/// <summary>Visible para pruebas de integración futuras.</summary>
public partial class Program;
