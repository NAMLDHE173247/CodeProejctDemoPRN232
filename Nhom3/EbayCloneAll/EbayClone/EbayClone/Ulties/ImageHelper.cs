using System.Text.RegularExpressions;

namespace EbayClone.Ulties
{
    public static class ImageHelper
    {
        public static async Task<string> SaveBase64Images(string imagesBase64, string subFolder, string webRootPath)
        {
            if (string.IsNullOrEmpty(imagesBase64)) return string.Empty;

            var imageUrls = new List<string>();
            var images = imagesBase64.Split(new[] { '|' }, StringSplitOptions.RemoveEmptyEntries);

            foreach (var imgData in images)
            {
                var trimmedData = imgData.Trim();
                // Check if it's a base64 data URL
                if (trimmedData.StartsWith("data:image"))
                {
                    try
                    {
                        // Default extension
                        var extension = ".jpg";
                        // Try to extract real extension from data:image/xxx;base64,
                        var match = Regex.Match(trimmedData, @"data:image/([^;]+);base64,");
                        if (match.Success)
                        {
                            var mimeType = match.Groups[1].Value;
                            extension = "." + mimeType.Replace("jpeg", "jpg");
                        }

                        var base64Data = trimmedData.Substring(trimmedData.IndexOf(",") + 1);
                        var imageBytes = Convert.FromBase64String(base64Data);
                        
                        var fileName = Guid.NewGuid().ToString() + extension;
                        // Use Path.AltDirectorySeparatorChar or forward slash for web URLs
                        var relativePath = "uploads/" + subFolder + "/" + fileName;
                        var absolutePath = Path.Combine(webRootPath, "uploads", subFolder, fileName);

                        // Ensure directory exists
                        var directory = Path.GetDirectoryName(absolutePath);
                        if (!Directory.Exists(directory))
                        {
                            Directory.CreateDirectory(directory);
                        }

                        await File.WriteAllBytesAsync(absolutePath, imageBytes);
                        imageUrls.Add(relativePath);
                    }
                    catch
                    {
                        // Log error or skip if invalid base64
                        continue;
                    }
                }
                else
                {
                    // It's already a URL (e.g. from a previous upload or external source), keep it
                    imageUrls.Add(trimmedData);
                }
            }

            return string.Join("|", imageUrls);
        }
    }
}
