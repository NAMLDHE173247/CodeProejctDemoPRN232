using EbayClone.Model;
using EbayClone.Models;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using System.Data;

namespace EbayClone.Data
{
    public class TrackingBulkInserter
    {
        private readonly SQLServerDBContext _db;
        private readonly ILogger<TrackingBulkInserter> _logger;

        public TrackingBulkInserter(
            SQLServerDBContext db,
            ILogger<TrackingBulkInserter> logger)
        {
            _db = db;
            _logger = logger;
        }

        public async Task<List<Guid>> BulkInsertIdempotentAsync(
            IReadOnlyCollection<TrackingLog> logs,
            CancellationToken cancellationToken = default)
        {
            if (logs.Count == 0) return new List<Guid>();

            var connection = (SqlConnection)_db.Database.GetDbConnection();

            if (connection.State != ConnectionState.Open)
            {
                await connection.OpenAsync(cancellationToken);
            }

            await using var transaction = (SqlTransaction)await connection.BeginTransactionAsync(cancellationToken);

            try
            {
                using (var createStageCmd = connection.CreateCommand())
                {
                    createStageCmd.Transaction = transaction;
                    createStageCmd.CommandText = @"
CREATE TABLE #TrackingStage
(
    Id UNIQUEIDENTIFIER NOT NULL,
    UserId INT NULL,
    EventType NVARCHAR(100) NOT NULL,
    EntityType NVARCHAR(100) NOT NULL,
    EntityId NVARCHAR(200) NULL,
    Metadata NVARCHAR(MAX) NULL,
    Device NVARCHAR(1000) NULL,
    IpAddress NVARCHAR(100) NULL,
    SessionId NVARCHAR(200) NULL,
    CreatedAt DATETIME2 NOT NULL
);

CREATE TABLE #AcceptedIds
(
    Id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY
);";
                    await createStageCmd.ExecuteNonQueryAsync(cancellationToken);
                }

                using (var bulk = new SqlBulkCopy(connection, SqlBulkCopyOptions.CheckConstraints, transaction))
                {
                    bulk.DestinationTableName = "#TrackingStage";
                    bulk.BatchSize = logs.Count;
                    bulk.BulkCopyTimeout = 60;

                    var table = BuildTrackingDataTable(logs);
                    await bulk.WriteToServerAsync(table, cancellationToken);
                }

                using (var dedupeCmd = connection.CreateCommand())
                {
                    dedupeCmd.Transaction = transaction;
                    dedupeCmd.CommandText = @"
INSERT INTO dbo.TrackingLogDedups (TrackingLogId, FirstSeenAt)
OUTPUT inserted.TrackingLogId INTO #AcceptedIds(Id)
SELECT s.Id, SYSUTCDATETIME()
FROM #TrackingStage s
WHERE NOT EXISTS
(
    SELECT 1
    FROM dbo.TrackingLogDedups d
    WHERE d.TrackingLogId = s.Id
);";
                    await dedupeCmd.ExecuteNonQueryAsync(cancellationToken);
                }

                using (var insertCmd = connection.CreateCommand())
                {
                    insertCmd.Transaction = transaction;
                    insertCmd.CommandText = @"
INSERT INTO dbo.TrackingLogs
(
    Id,
    UserId,
    EventType,
    EntityType,
    EntityId,
    Metadata,
    Device,
    IpAddress,
    SessionId,
    CreatedAt
)
SELECT
    s.Id,
    s.UserId,
    s.EventType,
    s.EntityType,
    s.EntityId,
    s.Metadata,
    s.Device,
    s.IpAddress,
    s.SessionId,
    s.CreatedAt
FROM #TrackingStage s
INNER JOIN #AcceptedIds a ON a.Id = s.Id;";
                    await insertCmd.ExecuteNonQueryAsync(cancellationToken);
                }

                var acceptedIds = new List<Guid>();
                using (var readAcceptedCmd = connection.CreateCommand())
                {
                    readAcceptedCmd.Transaction = transaction;
                    readAcceptedCmd.CommandText = @"SELECT Id FROM #AcceptedIds;";

                    await using var reader = await readAcceptedCmd.ExecuteReaderAsync(cancellationToken);
                    while (await reader.ReadAsync(cancellationToken))
                    {
                        acceptedIds.Add(reader.GetGuid(0));
                    }
                }

                await transaction.CommitAsync(cancellationToken);
                return acceptedIds;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "BulkInsertIdempotentAsync failed");
                await transaction.RollbackAsync(cancellationToken);
                throw;
            }
        }

        private static DataTable BuildTrackingDataTable(IReadOnlyCollection<TrackingLog> logs)
        {
            var table = new DataTable();

            table.Columns.Add("Id", typeof(Guid));
            table.Columns.Add("UserId", typeof(int));
            table.Columns.Add("EventType", typeof(string));
            table.Columns.Add("EntityType", typeof(string));
            table.Columns.Add("EntityId", typeof(string));
            table.Columns.Add("Metadata", typeof(string));
            table.Columns.Add("Device", typeof(string));
            table.Columns.Add("IpAddress", typeof(string));
            table.Columns.Add("SessionId", typeof(string));
            table.Columns.Add("CreatedAt", typeof(DateTime));

            foreach (var log in logs)
            {
                var row = table.NewRow();
                row["Id"] = log.Id;
                row["UserId"] = log.UserId.HasValue ? log.UserId.Value : DBNull.Value;
                row["EventType"] = log.EventType;
                row["EntityType"] = log.EntityType;
                row["EntityId"] = (object?)log.EntityId ?? DBNull.Value;
                row["Metadata"] = (object?)log.Metadata ?? DBNull.Value;
                row["Device"] = (object?)log.Device ?? DBNull.Value;
                row["IpAddress"] = (object?)log.IpAddress ?? DBNull.Value;
                row["SessionId"] = (object?)log.SessionId ?? DBNull.Value;
                row["CreatedAt"] = log.CreatedAt;
                table.Rows.Add(row);
            }

            return table;
        }
    }
}