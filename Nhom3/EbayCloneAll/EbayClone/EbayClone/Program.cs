using EbayClone.Data;
using EbayClone.Hub;
using EbayClone.Middlewares;
using EbayClone.Model;
using EbayClone.Models.ML;
using EbayClone.Options;
using EbayClone.Queue;
using EbayClone.Seeder;
using EbayClone.Services;
using EbayClone.Services.Background;
using EbayClone.Services.Imp;
using EbayClone.Services.Implement;
using EbayClone.Services.Inf;
using EbayClone.Services.Interface;
using EbayClone.Worker;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Server.Kestrel.Core;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.ML;
using Nest;
using StackExchange.Redis;
using Microsoft.OpenApi;
using Microsoft.OpenApi.Models;
using Microsoft.AspNetCore.DataProtection;

var builder = WebApplication.CreateBuilder(args);
// Kestrel: lắng nghe port 5001, Http1 + Http2 (không cấu hình Backlog bất thường)
builder.WebHost.ConfigureKestrel(serverOptions =>
{
    serverOptions.ListenAnyIP(5001, listenOptions =>
    {
        listenOptions.Protocols = HttpProtocols.Http1AndHttp2;
    });
});
// Số Thread tối thiểu vừa đủ để Redis callback không bị starvation ở peak load
ThreadPool.SetMinThreads(400, 400);
//redis cache
var redis = ConnectionMultiplexer.Connect(builder.Configuration["Redis:ConnectionString"]);
builder.Services.AddSingleton<IConnectionMultiplexer>(redis);
// Add services
builder.Services.AddMemoryCache();
builder.Services.AddControllers();
builder.Services.AddDbContextPool<SQLServerDBContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("MyCnn"))
);
builder.Services.AddHttpContextAccessor();
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = "Bearer";
    options.DefaultChallengeScheme = "Bearer";
}).AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;
    options.TokenValidationParameters = new Microsoft.IdentityModel.Tokens.TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new Microsoft.IdentityModel.Tokens.SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes(builder.Configuration.GetValue<string>("jwt_signer_key"))),
        ValidateIssuer = false,
        ValidateAudience = false,
        ClockSkew = TimeSpan.Zero
    };
});
// builder.Services.AddDataProtection();
builder.Services.AddDataProtection()
    .SetApplicationName("EbayClone")
    .PersistKeysToStackExchangeRedis(redis, "DataProtection-Keys");
//builder.Services.AddDataProtection().SetApplicationName("EbayClone").PersistKeysToStackExchangeRedis(redis, "DataProtection-Keys");

//builder.Services.AddAuthentication(options =>
//{
//    options.DefaultAuthenticateScheme = "Bearer";
//    options.DefaultChallengeScheme = "Bearer";
//}).AddJwtBearer(options =>
//{
//    options.RequireHttpsMetadata = false;
//    options.SaveToken = true;
//    options.TokenValidationParameters = new Microsoft.IdentityModel.Tokens.TokenValidationParameters
//    {
//        ValidateIssuerSigningKey = true,
//        IssuerSigningKey = new Microsoft.IdentityModel.Tokens.SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes(builder.Configuration.GetValue<string>("jwt_signer_key"))),
//        ValidateIssuer = false,
//        ValidateAudience = false,
//        ClockSkew = TimeSpan.Zero
//    };
//});


builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IPersonalRegistrationService, PersonalRegistrationService>();
builder.Services.AddScoped<ITwoFactorService, TwoFactorService>();
builder.Services.AddScoped<IJwtSerivice, JwtService>();
builder.Services.AddScoped<IOrderService, OrderService>();
builder.Services.AddScoped<IDisputeService, DisputeService>();
builder.Services.AddScoped<IDisputeBuyerSellerService, DisputeBuyerSellerService>();
builder.Services.AddScoped<IAuctionService, AuctionService>();
builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddScoped<IFeedbackService, FeedbackService>();
builder.Services.AddScoped<ICartService, CartService>();
builder.Services.AddScoped<ICartItemService, CartItemService>();
builder.Services.AddScoped<ICategoryService, CategoryService>();
builder.Services.AddScoped<ICheckoutService, CheckoutService>();
builder.Services.AddScoped<IPaymentService, PaymentService>();
builder.Services.AddScoped<IProductVariantService, ProductVariantService>();
builder.Services.AddScoped<IOrderItemService, OrderItemService>();
builder.Services.AddSingleton<IEmailService, EmailService>();
builder.Services.AddScoped<IEmailTemplateService, EmailTemplateService>();
builder.Services.AddScoped<ITemplateService, TemplateService>();
builder.Services.AddScoped<ISystemEmailService, SystemEmailService>();
builder.Services.AddScoped<IAnalyticsService, AnalyticsService>();
builder.Services.AddSingleton<IAuditLogService, AuditLogService>();
builder.Services.AddScoped<IRevertService, RevertService>();
builder.Services.AddScoped<ISellerRankingService, SellerRankingService>();
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddScoped<IAnalysticsService, AnalysticsService>();
builder.Services.AddScoped<IAccountApprovalService, AccountApprovalService>();


builder.Services.AddScoped<RecommendationService>();
// Inject Mass Notification Infrastructure
builder.Services.AddSingleton<NotificationChannelQueue>();
builder.Services.AddHostedService<NotificationQueueWorker>();
builder.Services.AddHostedService<OrderMonitorWorker>();
builder.Services.AddHostedService<UserBanMonitorWorker>();
builder.Services.AddHostedService<RevenueReleaseWorker>();
builder.Services.AddHostedService<DisputeDeadlineWorker>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", builder =>
        builder.SetIsOriginAllowed(origin => true) // Cho phép tất cả các nguồn
               .AllowAnyMethod()
               .AllowAnyHeader()
               .AllowCredentials()); // Quan trọng nếu có gửi cookie/token
});
builder.Services.AddHttpContextAccessor();
// builder.Services.AddSignalR();
builder.Services.AddSignalR().AddStackExchangeRedis(builder.Configuration["Redis:ConnectionString"]);


builder.Services.AddScoped<IStatisticService, StatisticService>();
builder.Services.AddScoped<ISellerTrustSafetyService, SellerTrustSafetyService>();
builder.Services.AddHostedService<SellerRiskScannerHostedService>();
builder.Services.AddHostedService<AuditLogWorker>();

builder.Services.AddSingleton<ProductModerationQueue>();
builder.Services.AddHostedService<ProductModerationWorker>();

builder.Services.AddSingleton<EmailQueue>();
// builder.Services.AddHostedService<EmailBackgroundWorker>();

builder.Services.AddHostedService<SellerRankingResetWorker>();
builder.Services.AddHostedService<AccountAutoApprovalWorker>();
builder.Services.AddHostedService<CheckSuspendSellerWorker>();
builder.Services.AddHostedService<CheckViolationSuspendedWorker>();


builder.Services.AddScoped<RecommendationTrainer>();
builder.Services.AddScoped<ElasticsearchService>();
builder.Services.AddSingleton<IElasticClient>(sp =>
{
    var settings = new ConnectionSettings(
        new Uri("http://localhost:9200"))
        .DefaultIndex("products");

    return new ElasticClient(settings);
});
// builder.Services.AddDataProtection(); 
// builder.Services.AddDataProtection(); // Removed/Commented redundant call

builder.Services.AddSingleton<IAuditDataProtectionService, AuditDataProtectionService>();
builder.Services.AddScoped<IAuditSensitiveLogService, AuditSensitiveLogService>();
//searrch service
builder.Services.AddScoped<TrackingBulkInserter>();
builder.Services.AddSingleton<ITrackingIngressBuffer, TrackingIngressBuffer>();
builder.Services.AddHostedService(sp =>
    (TrackingIngressBuffer)sp.GetRequiredService<ITrackingIngressBuffer>());

builder.Services.AddHostedService<RecommendationTrainingWorker>();
builder.Services.Configure<TrackingOptions>(
    builder.Configuration.GetSection("Tracking"));
builder.Services.AddOptions<TwilioOptions>()
    .Bind(builder.Configuration.GetSection(TwilioOptions.SectionName))
    .Validate(
        options => !string.IsNullOrWhiteSpace(options.AccountSid)
            && !string.IsNullOrWhiteSpace(options.AuthToken)
            && System.Text.RegularExpressions.Regex.IsMatch(options.FromPhoneNumber ?? string.Empty, @"^\+[1-9]\d{1,14}$"),
        "Twilio configuration is missing required values.");
builder.Services.Configure<SecuritySettings>(
    builder.Configuration.GetSection("SecuritySettings"));
builder.Services.Configure<ApiRequestLoggingOptions>(options => { });
builder.Services.AddSingleton<IApiRequestLogBuffer, ApiRequestLogBuffer>();
builder.Services.AddHostedService<ApiRequestLogWorker>();
builder.Services.AddScoped<ITrackingService, TrackingService>();
builder.Services.AddHttpClient<ISmsSender, TwilioSmsSender>((serviceProvider, httpClient) =>
{
    var twilioOptions = serviceProvider
        .GetRequiredService<Microsoft.Extensions.Options.IOptions<TwilioOptions>>()
        .Value;

    httpClient.BaseAddress = new Uri($"https://api.twilio.com/2010-04-01/Accounts/{twilioOptions.AccountSid}/");
    httpClient.Timeout = TimeSpan.FromSeconds(30);
});
builder.Services.AddHostedService<TrackingLogWorker>();
var modelPath = Path.Combine("mlmodels", "recommendation.zip");

if (File.Exists(modelPath))
{
    builder.Services.AddPredictionEnginePool<ProductInteraction, ProductPrediction>()
        .FromFile(modelPath);
}
else
{
    Console.WriteLine("[ML] Model not found → using fallback only");
}
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "EbayClone API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme. Example: \"Authorization: Bearer {token}\"",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            new string[] {}
        }
    });
});

var app = builder.Build();

// Configuration for Nginx/K8s Load Balancer
app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
});

app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "EbayClone API v1");
});
//ratelimit
//app.UseMiddleware<RateLimitMiddleware>();
//seed

using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<SQLServerDBContext>();
    var env = scope.ServiceProvider.GetRequiredService<IWebHostEnvironment>();

    await DbInitializer.SeedAsync(context, env);
}
app.UseRouting();
app.UseCors("AllowAll");

// Configure the HTTP request pipeline.
app.UseMiddleware<RequestTelemetryMiddleware>();
app.UseMiddleware<GlobalExceptionHandler>();
app.UseStaticFiles();
app.UseMiddleware<AuthenticationMiddleware>();

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHub<NotificationHub>("/hubs/notification");
app.MapHub<DisputeHub>("/hubs/dispute");
app.MapHub<ReportHub>("/hubs/report");
app.MapFallbackToFile("/index.html");

app.Run();
