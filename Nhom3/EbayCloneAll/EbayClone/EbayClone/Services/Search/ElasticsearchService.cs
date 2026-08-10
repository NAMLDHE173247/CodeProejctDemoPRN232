using Nest;
using EbayClone.Model;
using EbayClone.Models.Search;

public class ElasticsearchService
{
    private readonly IElasticClient _client;

    public ElasticsearchService(IElasticClient client)
    {
        _client = client;
    }

    public async Task IndexProduct(Product product)
    {
        var doc = new ProductSearchDocument
        {
            Id = product.Id,
            Name = product.Name,
            Description = product.Description,
            Category = product.Category?.Name,
            Brand = product.Branch?.Name,
            Price = product.Price,
            Suggest = new[]
            {
                product.Name,
                product.Category?.Name ?? "",
                product.Description ?? ""
            }
        };

        await _client.IndexAsync(doc, i => i.Index("products"));
    }

    public async Task<ISearchResponse<ProductSearchDocument>> Search(string keyword)
    {
        return await _client.SearchAsync<ProductSearchDocument>(s => s
            .Index("products")
            .From(0)
            .Size(50)
            .Query(q => q
                .Bool(b => b
                    .Must(m => m
                        .MultiMatch(mm => mm
                            .Fields(f => f
                                .Field(p => p.Name, 2.0) // boost name
                                .Field(p => p.Description))
                            .Query(keyword)
                        )
                    )
                    .Should(sh => sh
                        .FunctionScore(fs => fs
                            .Functions(f => f
                                .FieldValueFactor(fvf => fvf
                                    .Field("price") // ví dụ scoring
                                    .Factor(0.0001)
                                )
                            )
                        )
                    )
                )
            )
        );
    }

    // 🔥 autocomplete
    public async Task<ISearchResponse<ProductSearchDocument>> Suggest(string keyword)
    {
        return await _client.SearchAsync<ProductSearchDocument>(s => s
            .Index("products")
            .Suggest(su => su
                .Completion("suggestions", cs => cs
                    .Field(f => f.Suggest)
                    .Prefix(keyword)
                    .Size(5)
                )
            )
        );
    }

    public async Task DeleteProduct(int productId)
    {
        await _client.DeleteAsync<ProductSearchDocument>(productId, d => d.Index("products"));
    }
}