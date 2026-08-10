using Microsoft.ML;
using Microsoft.ML.Trainers;
using EbayClone.Model;
using EbayClone.Models.ML;

public class RecommendationTrainer
{
    private readonly SQLServerDBContext _db;

    public RecommendationTrainer(SQLServerDBContext db)
    {
        _db = db;
    }

    public void Train()
    {
        var mlContext = new MLContext();

        var recentDate = DateTime.UtcNow.AddDays(-30);

        var rawData = _db.TrackingLogs
            .Where(x => x.EntityType == "product" && x.UserId != null && x.CreatedAt >= recentDate)
            .Select(x => new { x.UserId, x.EntityId, x.EventType })
            .ToList();

        Console.WriteLine($"[ML] Raw data count: {rawData.Count}");

        var data = rawData
    .Select(x =>
    {
        if (!int.TryParse(x.EntityId, out var parsedId))
            return null;

        return new ProductInteraction
        {
            userId = (float)x.UserId.Value,
            productId = parsedId,
            Label = x.EventType?.ToUpper() switch
            {
                "VIEW_PRODUCT" => 1,
                "CLICK_PRODUCT" => 2,
                "ADD_TO_CART" => 4,
                "PURCHASE" => 5,
                _ => 0
            }
        };
    })
    .Where(x => x != null && x.Label > 0)
    .ToList();

        Console.WriteLine($"[ML] Valid training data count: {data.Count}");

        if (data.Count < 5)
        {
            Console.WriteLine("[ML] Not enough data to train model ? skip training");
            return; 
        }

        var dataView = mlContext.Data.LoadFromEnumerable(data);

        var pipeline =
            mlContext.Transforms.Conversion.MapValueToKey("userId")
            .Append(mlContext.Transforms.Conversion.MapValueToKey("productId"))
            .Append(mlContext.Recommendation().Trainers.MatrixFactorization(
                new MatrixFactorizationTrainer.Options
                {
                    MatrixColumnIndexColumnName = "userId",
                    MatrixRowIndexColumnName = "productId",
                    LabelColumnName = "Label",
                    NumberOfIterations = 20,
                    ApproximationRank = 100
                }));

        var model = pipeline.Fit(dataView);
        Directory.CreateDirectory("mlmodels");

        mlContext.Model.Save(model, dataView.Schema, "mlmodels/recommendation.zip");

        Console.WriteLine("[ML] Model trained & saved successfully");
    }
}