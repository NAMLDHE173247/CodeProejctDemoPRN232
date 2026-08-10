using EbayClone.Model;
using EbayClone.Services.Interface;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

public class RevertService : IRevertService
{
    private readonly SQLServerDBContext _db;

    public RevertService(SQLServerDBContext db)
    {
        _db = db;
    }

    public async Task Revert(Guid auditId)
    {
        var log = await _db.AuditLogs.FindAsync(auditId);

        if (log == null)
            throw new Exception("Audit log not found");

        if (!log.CanRevert)
            throw new Exception("Cannot revert this action");

        var entityType = Type.GetType($"EbayClone.Models.{log.EntityType}");

        if (entityType == null)
            throw new Exception("Entity type not found");

        var oldData = JsonSerializer.Deserialize(log.OldData, entityType);

        _db.Update(oldData);

        await _db.SaveChangesAsync();
    }
}