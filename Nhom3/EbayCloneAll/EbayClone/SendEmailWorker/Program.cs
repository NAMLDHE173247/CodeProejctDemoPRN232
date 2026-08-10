using EbayClone.Model;
using Microsoft.EntityFrameworkCore;
using SendEmailWorker;

var builder = Host.CreateApplicationBuilder(args);

// DBContext của bạn có móc vào HttpContext để lấy thông tin User (CreateBy, UpdateBy...)
// Vì Worker chạy ngầm không có Browser/HTTP, ta đăng ký giả lập HttpContextAccessor rỗng để DBContext không bị Crash.
builder.Services.AddHttpContextAccessor();
builder.Services.AddSingleton<Microsoft.AspNetCore.Http.IHttpContextAccessor, Microsoft.AspNetCore.Http.HttpContextAccessor>();
builder.Services.AddDbContext<SQLServerDBContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("MyCnn"))
);

builder.Services.AddHostedService<Worker>();

var host = builder.Build();
host.Run();
