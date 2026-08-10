namespace EbayClone.Constants
{
    public static class AppRoles
    {
        public const string SuperAdmin = "SuperAdmin";
        public const string Admin = "Admin";
        public const string Support = "Support";
        public const string Monitor = "Monitor";
        public const string Compliance = "Compliance";
        public const string Seller = "Seller";
        public const string Buyer = "Buyer";

        // Composite role strings for [Authorize] attributes
        public const string SuperAdminOrAdmin = SuperAdmin + "," + Admin;
        public const string SuperAdminOrSupport = SuperAdmin + "," + Support;
        public const string SuperAdminOrMonitor = SuperAdmin + "," + Monitor;
        public const string SuperAdminOrCompliance = SuperAdmin + "," + Compliance;
        public const string AllAdminRoles = SuperAdmin + "," + Admin + "," + Support + "," + Monitor + "," + Compliance;
    }
}
