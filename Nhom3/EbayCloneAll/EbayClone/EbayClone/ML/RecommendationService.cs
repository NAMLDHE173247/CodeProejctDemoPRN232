using Microsoft.ML;
using EbayClone.Models.ML;

using Microsoft.Extensions.ML;

public class RecommendationService
{
    private readonly PredictionEnginePool<ProductInteraction, ProductPrediction>? _pool;

    public RecommendationService(IServiceProvider provider)
    {
        _pool = provider.GetService<PredictionEnginePool<ProductInteraction, ProductPrediction>>();
    }

    public float Predict(int userId, int productId)
    {
        if (_pool == null)
            return 0; // fallback

        var input = new ProductInteraction
        {
            userId = userId,
            productId = productId
        };

        return _pool.Predict(input).Score;
    }
}

public class ProductPrediction
{
    public float Score { get; set; }
}