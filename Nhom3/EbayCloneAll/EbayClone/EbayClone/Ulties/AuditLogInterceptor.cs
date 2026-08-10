using EbayClone.dto.Attributes;
using EbayClone.Models;
using EbayClone.Services;
using EbayClone.Services.Inf;
using Microsoft.EntityFrameworkCore;

public static class AuditLogInterceptor
{
    public static List<AuditLogQueueItem> CreateAuditLogs(
        DbContext context,
        int? userId,
        string? ip,
        string? userAgent,
        string? endpoint,
        string? method,
        IAuditDataProtectionService protector)
    {
        var items = new List<AuditLogQueueItem>();

        var entries = context.ChangeTracker.Entries()
            .Where(e =>
                e.State == EntityState.Added ||
                e.State == EntityState.Modified ||
                e.State == EntityState.Deleted);

        foreach (var entry in entries)
        {
            if (entry.Entity is AuditLog || entry.Entity is AuditLogSensitiveData)
                continue;

            var attribute = entry.Entity.GetType()
                .GetCustomAttributes(typeof(AuditTrackAttribute), true)
                .FirstOrDefault() as AuditTrackAttribute;

            if (attribute == null)
                continue;

            var item = AuditLogBuilder.BuildAuditLogItem(
                entry,
                userId,
                ip,
                userAgent,
                endpoint,
                method,
                protector,
                attribute.AllowRevert);

            if (item != null)
                items.Add(item);
        }

        return items;
    }
}