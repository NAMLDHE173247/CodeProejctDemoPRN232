using System;
using System.Collections.Concurrent;
using System.Threading.Tasks;
using EbayClone.Model;
using HandlebarsDotNet;
using Microsoft.EntityFrameworkCore;
using EbayClone.Services.Interface;
using EbayClone.CustomException;

namespace EbayClone.Services.Imp
{
    public class TemplateService : ITemplateService
    {
        private readonly SQLServerDBContext _context;
        
        // Sử dụng ConcurrentDictionary để Cache các template ĐÃ BIÊN DỊCH.
        // Sử dụng ConcurrentDictionary để Cache các template ĐÃ BIÊN DỊCH (bao gồm cả Subject lẫn Body)
        private static readonly ConcurrentDictionary<string, (HandlebarsTemplate<object, object> Subject, HandlebarsTemplate<object, object> Body)> _compiledTemplatesCache = new();

        public TemplateService(SQLServerDBContext context)
        {
            _context = context;
        }

        public async Task<(string Subject, string Body)> RenderTemplateAsync(string templateCode, object data)
        {
            if (!_compiledTemplatesCache.TryGetValue(templateCode, out var compiledTemplate))
            {
                var templateEntity = await _context.EmailTemplates
                    .AsNoTracking()
                    .FirstOrDefaultAsync(t => t.TemplateCode == templateCode && t.IsActive);

                if (templateEntity == null) 
                {
                    throw new AppException(System.Net.HttpStatusCode.NotFound, 404, $"Template {templateCode} không tồn tại hoặc đã bị vô hiệu hóa!");
                }

                // Biên dịch template bằng CPU (Chỉ làm 1 lần duy nhất)
                var compiledSubject = Handlebars.Compile(templateEntity.Subject ?? string.Empty);
                var compiledBody = Handlebars.Compile(templateEntity.BodyContent ?? string.Empty);

                compiledTemplate = (compiledSubject, compiledBody);

                _compiledTemplatesCache.TryAdd(templateCode, compiledTemplate);
            }

            return (compiledTemplate.Subject(data), compiledTemplate.Body(data));
        }

        public void ClearCache(string templateCode)
        {
            _compiledTemplatesCache.TryRemove(templateCode, out _);
        }
    }
}
