using System;
using System.IO;
using Microsoft.Extensions.Configuration;

namespace EbayClone
{
    public class ConfigChecker
    {
        public static void Check()
        {
            try
            {
                var config = new ConfigurationBuilder()
                    .SetBasePath(Directory.GetCurrentDirectory())
                    .AddJsonFile("appsettings.json", optional: false, reloadOnChange: true)
                    .Build();
                
                Console.WriteLine("Configuration loaded successfully.");
                Console.WriteLine($"Redis ConnectionString: {config["Redis:ConnectionString"]}");
                Console.WriteLine($"MyCnn: {config.GetConnectionString("MyCnn")}");
            }
            catch (Exception ex)
            {
                Console.WriteLine("Error loading configuration:");
                Console.WriteLine(ex.ToString());
            }
        }
    }
}
