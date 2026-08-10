using EbayClone.dto.Attributes;
using EbayClone.Helpers;
using EbayClone.Models;
using EbayClone.Services.Inf;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System.Reflection;
using System.Text.Json;

namespace EbayClone.Services
{
    public static class AuditLogBuilder
    {
        public static AuditLogQueueItem? BuildAuditLogItem(
            EntityEntry entry,
            int? userId,
            string? ip,
            string? userAgent,
            string? endpoint,
            string? method,
            IAuditDataProtectionService protector,
            bool canRevert)
        {
            var log = new AuditLog
            {
                Id = Guid.NewGuid(),
                EntityType = entry.Entity.GetType().Name,
                Action = entry.State.ToString(),
                CreatedAt = DateTime.UtcNow,
                UserId = userId,
                CanRevert = canRevert,
                IpAddress = ip,
                UserAgent = userAgent,
                Endpoint = endpoint,
                Method = method,
                Entry = entry
            };

            var primaryKey = entry.Properties.FirstOrDefault(p => p.Metadata.IsPrimaryKey());
            if (primaryKey != null && entry.State != EntityState.Added)
            {
                log.EntityId = primaryKey.CurrentValue?.ToString();
            }

            var item = new AuditLogQueueItem
            {
                AuditLog = log
            };

            if (entry.State == EntityState.Added)
            {
                var maskedNew = new Dictionary<string, object?>();

                foreach (var prop in entry.Properties)
                {
                    if (prop.Metadata.IsPrimaryKey())
                        continue;

                    ProcessProperty(
                        entry,
                        prop,
                        prop.CurrentValue,
                        null,
                        maskedNew,
                        null,
                        item.SensitiveData,
                        log.Id,
                        protector,
                        isNewOnly: true,
                        isOldOnly: false);
                }

                log.NewData = JsonSerializer.Serialize(maskedNew);
            }

            if (entry.State == EntityState.Deleted)
            {
                var maskedOld = new Dictionary<string, object?>();

                foreach (var prop in entry.Properties)
                {
                    if (prop.Metadata.IsPrimaryKey())
                        continue;

                    ProcessProperty(
                        entry,
                        prop,
                        null,
                        prop.OriginalValue,
                        null,
                        maskedOld,
                        item.SensitiveData,
                        log.Id,
                        protector,
                        isNewOnly: false,
                        isOldOnly: true);
                }

                log.OldData = JsonSerializer.Serialize(maskedOld);
            }

            if (entry.State == EntityState.Modified)
            {
                var maskedOld = new Dictionary<string, object?>();
                var maskedNew = new Dictionary<string, object?>();

                foreach (var prop in entry.Properties)
                {
                    if (prop.Metadata.IsPrimaryKey())
                        continue;

                    if (!prop.IsModified)
                        continue;

                    if (Equals(prop.OriginalValue, prop.CurrentValue))
                        continue;

                    ProcessProperty(
                        entry,
                        prop,
                        prop.CurrentValue,
                        prop.OriginalValue,
                        maskedNew,
                        maskedOld,
                        item.SensitiveData,
                        log.Id,
                        protector,
                        isNewOnly: false,
                        isOldOnly: false);
                }

                if (maskedOld.Count == 0 && maskedNew.Count == 0)
                    return null;

                log.OldData = JsonSerializer.Serialize(maskedOld);
                log.NewData = JsonSerializer.Serialize(maskedNew);
            }

            return item;
        }

        private static void ProcessProperty(
            EntityEntry entry,
            PropertyEntry prop,
            object? currentValue,
            object? originalValue,
            Dictionary<string, object?>? maskedNew,
            Dictionary<string, object?>? maskedOld,
            List<AuditLogSensitiveData> sensitiveRows,
            Guid auditLogId,
            IAuditDataProtectionService protector,
            bool isNewOnly,
            bool isOldOnly)
        {
            var entityType = entry.Entity.GetType();
            var propertyInfo = entityType.GetProperty(prop.Metadata.Name, BindingFlags.Public | BindingFlags.Instance);
            var sensitiveAttr = propertyInfo?.GetCustomAttribute<AuditSensitiveAttribute>();

            if (maskedNew != null)
                maskedNew[prop.Metadata.Name] = AuditMaskingHelper.MaskValue(currentValue, sensitiveAttr);

            if (maskedOld != null)
                maskedOld[prop.Metadata.Name] = AuditMaskingHelper.MaskValue(originalValue, sensitiveAttr);

            if (sensitiveAttr == null)
                return;

            if (sensitiveAttr.RedactFully)
            {
                sensitiveRows.Add(new AuditLogSensitiveData
                {
                    Id = Guid.NewGuid(),
                    AuditLogId = auditLogId,
                    FieldName = prop.Metadata.Name,
                    OldValueProtected = isNewOnly ? null : "[REDACTED]",
                    NewValueProtected = isOldOnly ? null : "[REDACTED]",
                    StorageMode = "Redacted",
                    CreatedAt = DateTime.UtcNow
                });

                return;
            }

            sensitiveRows.Add(new AuditLogSensitiveData
            {
                Id = Guid.NewGuid(),
                AuditLogId = auditLogId,
                FieldName = prop.Metadata.Name,
                OldValueProtected = isNewOnly ? null : ProtectValue(originalValue, protector),
                NewValueProtected = isOldOnly ? null : ProtectValue(currentValue, protector),
                StorageMode = "Protected",
                CreatedAt = DateTime.UtcNow
            });
        }

        private static string? ProtectValue(object? value, IAuditDataProtectionService protector)
        {
            if (value == null) return null;

            var raw = value.ToString();
            if (string.IsNullOrWhiteSpace(raw))
                return raw;

            return protector.Protect(raw);
        }
    }
}