using EbayClone.Model;

namespace EbayClone.Services
{
    public class ProductModerationResult
    {
        public int Status { get; set; }
        public string Reason { get; set; }
    }

    public static class ProductModerationService
    {
        public static readonly string[] BannedWords = { "fake", "replica", "counterfeit", "copy", "illegal", "weapon", "drug", "dmm", "scam", "lừa đảo", "hack", "crack" };
        private static readonly string[] BannedImageTags = { "nsfw", "gore", "violence", "adult", "spam" };

        public static bool HasBannedWords(string input, out string foundWord)
        {
            foundWord = null;
            if (string.IsNullOrWhiteSpace(input)) return false;

            foreach (var word in BannedWords)
            {
                if (input.Contains(word, StringComparison.OrdinalIgnoreCase))
                {
                    foundWord = word;
                    return true;
                }
            }
            return false;
        }

        public static ProductModerationResult Review(Product product, List<ProductVariant> variants)
        {
            var errors = new List<string>();
            bool hasBannedWord = false;

            // Local function để kiểm tra từ cấm tối ưu
            void CheckBannedWord(string input, string fieldName)
            {
                if (HasBannedWords(input, out string word))
                {
                    errors.Add($"{fieldName} contains banned word: {word}");
                    hasBannedWord = true;
                }
            }

            // 1. Kiểm tra thông tin cơ bản
            if (string.IsNullOrWhiteSpace(product.Name)) 
                errors.Add("Name is required");
            else 
                CheckBannedWord(product.Name, "Name");

            if (string.IsNullOrWhiteSpace(product.Description))
                errors.Add("Description is missing");
            else
                CheckBannedWord(product.Description, "Description");

            if (string.IsNullOrWhiteSpace(product.Tags))
                errors.Add("Tags are missing");

            // Kiểm tra ảnh giả lập
            if (string.IsNullOrWhiteSpace(product.Images))
            {
                errors.Add("Product images are required");
            }
            else
            {
                foreach (var tag in BannedImageTags)
                {
                    if (product.Images.Contains(tag, StringComparison.OrdinalIgnoreCase))
                    {
                        errors.Add($"Image URL contains banned tags: {tag}");
                        hasBannedWord = true;
                        break;
                    }
                }
            }

            // 2. Kiểm tra logic kho và giá
            if (product.StockQuantity < 0) errors.Add("Stock cannot be negative");
            if (product.Price <= 0) errors.Add("Base price must be greater than 0");
            if (product.Weight <= 0) errors.Add("Weight must be greater than 0 and is required");
            
            // 3. Kiểm tra thông tin chi tiết (Origin, Material, Dimensions)
            if (string.IsNullOrWhiteSpace(product.Origin)) errors.Add("Origin is missing");
            if (string.IsNullOrWhiteSpace(product.Material)) errors.Add("Material is missing");
            if (string.IsNullOrWhiteSpace(product.Dimensions)) errors.Add("Dimensions are missing");

            // 3. Kiểm tra Variants (Nếu có)
            if (variants != null && variants.Count > 0)
            {
                int totalVariantQty = 0; // Tối ưu 2: Tính tổng trong cùng 1 vòng lặp để tránh duyệt list 2 lần
                
                foreach (var v in variants)
                {
                    totalVariantQty += v.Quantity;
                    if (v.Price <= 0) errors.Add($"Variant '{v.Name}' must have a price > 0");
                    CheckBannedWord(v.Name, $"Variant name '{v.Name}'");
                }

                if (totalVariantQty != product.StockQuantity)
                {
                    errors.Add($"Total variant quantity ({totalVariantQty}) must match StockQuantity ({product.StockQuantity})");
                }
            }

            // --- Quyết định trạng thái tự động ---

            // REJECT (2): Nếu dính từ cấm hoặc quá nhiều lỗi (>=3)
            // Tối ưu 3: Kiểm tra cờ hasBannedWord thay vì duyệt lại List chữ và dùng string.Contains()
            if (hasBannedWord || errors.Count >= 3)
                return new ProductModerationResult { Status = 2, Reason = string.Join(" | ", errors) };

            // FLAG (3): Có lỗi nhẹ cần Admin xem lại
            if (errors.Count > 0)
                return new ProductModerationResult { Status = 3, Reason = string.Join(" | ", errors) };

            // APPROVED (1): Hoàn hảo
            return new ProductModerationResult { Status = 1, Reason = null };
        }
    }
}
