import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { endPoint } from "@/config/siteConfig";
import { getAPIData, HTTP_METHODS } from "@/helper/apiHelper";
import {
  Alert,
  Badge,
  Box,
  Button,
  Container,
  Drawer,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  type SelectChangeEvent,
  Skeleton,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import FilterListIcon from "@mui/icons-material/FilterList";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import Products from "@/Components/Products/Products";
import FilterSidebar from "@/Components/FilterSidebar";
import { useSearchParams } from "react-router-dom";

interface ProductPropType {
  products?: Array<any>;
  searchTerm?: string;
}

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { label: "Newest Arrivals", sortBy: "createdAt", sortOrder: "desc" },
  { label: "Price: Low to High", sortBy: "salePrice", sortOrder: "asc" },
  { label: "Price: High to Low", sortBy: "salePrice", sortOrder: "desc" },
  { label: "Name: A to Z", sortBy: "name", sortOrder: "asc" },
  { label: "Name: Z to A", sortBy: "name", sortOrder: "desc" },
];

const ProductsRoute = ({
  products: prods,
  searchTerm: propSearchTerm = "",
}: ProductPropType) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const productsTopRef = useRef<HTMLDivElement | null>(null);

  // URL search params state
  const urlSearch = searchParams.get("search") || propSearchTerm || "";
  const urlCategory = searchParams.get("categoryId") || "";
  const urlSubcategory = searchParams.get("subcategoryId") || "";
  const urlBrand = searchParams.get("brand") || "";
  const urlMinPrice = searchParams.get("minPrice") || "";
  const urlMaxPrice = searchParams.get("maxPrice") || "";
  const urlSortBy = searchParams.get("sortBy") || "createdAt";
  const urlSortOrder = searchParams.get("sortOrder") || "desc";
  const urlPage = parseInt(searchParams.get("page") || "1", 10);

  // Local filter states synced with URL
  const [filters, setFilters] = useState<Record<string, any>>({
    search: urlSearch,
    categoryId: urlCategory,
    subcategoryId: urlSubcategory,
    brand: urlBrand,
    minPrice: urlMinPrice,
    maxPrice: urlMaxPrice,
    sortBy: urlSortBy,
    sortOrder: urlSortOrder,
  });

  const [page, setPage] = useState<number>(urlPage > 0 ? urlPage : 1);
  const [categories, setCategories] = useState<any[]>([]);
  const [subCategories, setSubCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [totalProducts, setTotalProducts] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  // Sync state when URL search params change externally (e.g. browser back/forward or navbar search)
  useEffect(() => {
    setFilters({
      search: urlSearch,
      categoryId: urlCategory,
      subcategoryId: urlSubcategory,
      brand: urlBrand,
      minPrice: urlMinPrice,
      maxPrice: urlMaxPrice,
      sortBy: urlSortBy,
      sortOrder: urlSortOrder,
    });
    setPage(urlPage > 0 ? urlPage : 1);
  }, [
    urlSearch,
    urlCategory,
    urlSubcategory,
    urlBrand,
    urlMinPrice,
    urlMaxPrice,
    urlSortBy,
    urlSortOrder,
    urlPage,
  ]);

  // Sync state to URL search parameters
  const updateUrlParams = useCallback(
    (newFilters: Record<string, any>, newPage: number) => {
      const params = new URLSearchParams();

      if (newFilters.search) params.set("search", newFilters.search);
      if (newFilters.categoryId) params.set("categoryId", newFilters.categoryId);
      if (newFilters.subcategoryId)
        params.set("subcategoryId", newFilters.subcategoryId);
      if (newFilters.brand) params.set("brand", newFilters.brand);
      if (newFilters.minPrice !== "" && newFilters.minPrice !== undefined && newFilters.minPrice !== null)
        params.set("minPrice", String(newFilters.minPrice));
      if (newFilters.maxPrice !== "" && newFilters.maxPrice !== undefined && newFilters.maxPrice !== null)
        params.set("maxPrice", String(newFilters.maxPrice));
      if (newFilters.sortBy) params.set("sortBy", newFilters.sortBy);
      if (newFilters.sortOrder) params.set("sortOrder", newFilters.sortOrder);
      if (newPage > 1) params.set("page", String(newPage));

      setSearchParams(params, { replace: true });
    },
    [setSearchParams],
  );

  // Fetch Categories
  const fetchCategories = useCallback(async () => {
    try {
      const response = await getAPIData(
        endPoint.category.list,
        {},
        HTTP_METHODS.GET,
      );
      if (response?.code === "0000") {
        setCategories(response?.data ?? []);
      }
    } catch (err) {
      console.error("Error fetching categories:", err);
    }
  }, []);

  // Fetch Brands
  const fetchBrands = useCallback(async () => {
    try {
      const response = await getAPIData(
        endPoint.product.brandList,
        {},
        HTTP_METHODS.GET,
      );
      if (response?.code === "0000") {
        setBrands(response?.data ?? []);
      }
    } catch (err) {
      console.error("Error fetching brands:", err);
    }
  }, []);

  // Fetch Subcategories when category changes
  const fetchSubCategories = useCallback(async (catId: string) => {
    if (!catId) {
      setSubCategories([]);
      return;
    }
    try {
      const response = await getAPIData(
        endPoint.subcategory.listByCategory,
        { categoryId: catId },
        HTTP_METHODS.GET,
      );
      if (response?.code === "0000") {
        setSubCategories(response?.data ?? []);
      }
    } catch (err) {
      console.error("Error fetching subcategories:", err);
    }
  }, []);

  // Initial load: Categories & Brands
  useEffect(() => {
    fetchCategories();
    fetchBrands();
  }, [fetchCategories, fetchBrands]);

  // Load subcategories whenever category filter changes
  useEffect(() => {
    fetchSubCategories(filters.categoryId);
  }, [filters.categoryId, fetchSubCategories]);

  // Fetch Products
  const fetchProducts = useCallback(
    async (currentFilters: Record<string, any>, currentPage: number) => {
      try {
        setLoading(true);
        setError(null);

        // If products are passed directly as props (e.g. for a static list)
        if (prods && Array.isArray(prods)) {
          setProducts(prods);
          setTotalProducts(prods.length);
          setTotalPages(Math.ceil(prods.length / PAGE_SIZE) || 1);
          setLoading(false);
          return;
        }

        const sanitizedFilters: Record<string, any> = {};
        if (currentFilters.search) sanitizedFilters.search = currentFilters.search;
        if (currentFilters.categoryId)
          sanitizedFilters.categoryId = currentFilters.categoryId;
        if (currentFilters.subcategoryId)
          sanitizedFilters.subcategoryId = currentFilters.subcategoryId;
        if (currentFilters.brand) sanitizedFilters.brand = currentFilters.brand;
        if (
          currentFilters.minPrice !== "" &&
          currentFilters.minPrice !== undefined &&
          currentFilters.minPrice !== null
        ) {
          sanitizedFilters.minPrice = Number(currentFilters.minPrice);
        }
        if (
          currentFilters.maxPrice !== "" &&
          currentFilters.maxPrice !== undefined &&
          currentFilters.maxPrice !== null
        ) {
          sanitizedFilters.maxPrice = Number(currentFilters.maxPrice);
        }
        if (currentFilters.sortBy) sanitizedFilters.sortBy = currentFilters.sortBy;
        if (currentFilters.sortOrder)
          sanitizedFilters.sortOrder = currentFilters.sortOrder;

        const payload = {
          page: currentPage,
          limit: PAGE_SIZE,
          filters: sanitizedFilters,
        };

        const prodRes = await getAPIData(
          endPoint.product.list,
          payload,
          HTTP_METHODS.POST,
        );

        if (prodRes?.code === "0000") {
          const records = prodRes?.data?.records ?? [];
          const total = prodRes?.data?.total ?? records.length;
          const pages = (prodRes?.data?.pages ?? Math.ceil(total / PAGE_SIZE)) || 1;

          setProducts(records);
          setTotalProducts(total);
          setTotalPages(pages);
        } else {
          setError(prodRes?.message || "Failed to load products");
        }
      } catch (err: any) {
        console.error("Error fetching products:", err);
        setError(err?.message || "Something went wrong while loading products");
      } finally {
        setLoading(false);
      }
    },
    [prods],
  );

  // Fetch products whenever filters or page changes
  useEffect(() => {
    fetchProducts(filters, page);
  }, [filters, page, fetchProducts]);

  // Handle filter changes from Sidebar
  const handleFilterChange = (newFilterUpdates: Partial<Record<string, any>>) => {
    const updated = { ...filters, ...newFilterUpdates };
    setFilters(updated);
    setPage(1); // Reset to page 1 on filter change
    updateUrlParams(updated, 1);
  };

  // Reset all filters
  const resetFilters = () => {
    const defaultFilters = {
      search: "",
      categoryId: "",
      subcategoryId: "",
      brand: "",
      minPrice: "",
      maxPrice: "",
      sortBy: "createdAt",
      sortOrder: "desc",
    };
    setFilters(defaultFilters);
    setPage(1);
    updateUrlParams(defaultFilters, 1);
  };

  // Handle Sort Change
  const currentSortKey = useMemo(() => {
    return `${filters.sortBy || "createdAt"}:${filters.sortOrder || "desc"}`;
  }, [filters.sortBy, filters.sortOrder]);

  const handleSortChange = (event: SelectChangeEvent<string>) => {
    const [sortBy, sortOrder] = event.target.value.split(":");
    handleFilterChange({ sortBy, sortOrder });
  };

  // Handle Page Change
  const handlePageChange = (_event: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
    updateUrlParams(filters, value);
    if (productsTopRef.current) {
      productsTopRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Count active filters
  const activeFilterCount = useMemo(() => {
    return [
      filters.categoryId,
      filters.subcategoryId,
      filters.brand,
      filters.minPrice !== "" && filters.minPrice !== undefined && filters.minPrice !== null,
      filters.maxPrice !== "" && filters.maxPrice !== undefined && filters.maxPrice !== null,
    ].filter(Boolean).length;
  }, [filters]);

  const selectedCategoryName = useMemo(() => {
    if (!filters.categoryId) return null;
    return categories.find((c) => String(c.id) === String(filters.categoryId))?.name;
  }, [filters.categoryId, categories]);

  return (
    <Container maxWidth="xl" sx={{ py: 3 }} ref={productsTopRef}>
      {/* Top Header / Breadcrumb / Result Info */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            {filters.search
              ? `Results for "${filters.search}"`
              : selectedCategoryName
                ? selectedCategoryName
                : "All Products"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {loading
              ? "Searching products..."
              : `Showing ${totalProducts === 0
                ? 0
                : (page - 1) * PAGE_SIZE + 1
              }–${Math.min(page * PAGE_SIZE, totalProducts)} of ${totalProducts} items`}
          </Typography>
        </Box>

        {/* Sort & Mobile Filter Toggle */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          {isMobile && (
            <Button
              variant="outlined"
              size="small"
              startIcon={
                <Badge badgeContent={activeFilterCount} color="primary">
                  <FilterListIcon />
                </Badge>
              }
              onClick={() => setMobileDrawerOpen(true)}
              sx={{ textTransform: "none", borderRadius: 2 }}
            >
              Filters
            </Button>
          )}

          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel id="product-sort-label">Sort by</InputLabel>
            <Select
              labelId="product-sort-label"
              value={currentSortKey}
              label="Sort by"
              onChange={handleSortChange}
            >
              {SORT_OPTIONS.map((opt) => (
                <MenuItem
                  key={`${opt.sortBy}:${opt.sortOrder}`}
                  value={`${opt.sortBy}:${opt.sortOrder}`}
                >
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </Box>

      {/* Main Content Layout */}
      <Box
        sx={{
          display: "flex",
          alignItems: "flex-start",
          gap: 3,
        }}
      >
        {/* Desktop Filter Sidebar */}
        {!isMobile && (
          <Box sx={{ width: 280, flexShrink: 0 }}>
            <FilterSidebar
              filters={filters}
              onFilterChange={handleFilterChange}
              onReset={resetFilters}
              categories={categories}
              subCategories={subCategories}
              brands={brands}
            />
          </Box>
        )}

        {/* Mobile Filter Drawer */}
        {isMobile && (
          <Drawer
            anchor="left"
            open={mobileDrawerOpen}
            onClose={() => setMobileDrawerOpen(false)}
            PaperProps={{ sx: { width: 300, p: 2 } }}
          >
            <FilterSidebar
              filters={filters}
              onFilterChange={(newFilters) => {
                handleFilterChange(newFilters);
              }}
              onReset={() => {
                resetFilters();
                setMobileDrawerOpen(false);
              }}
              categories={categories}
              subCategories={subCategories}
              brands={brands}
              onClose={() => setMobileDrawerOpen(false)}
            />
          </Drawer>
        )}

        {/* Products Area */}
        <Box sx={{ flexGrow: 1, minWidth: 0, width: "100%" }}>
          {error ? (
            <Alert
              severity="error"
              variant="outlined"
              sx={{ maxWidth: 600, mx: "auto", my: 4 }}
              action={
                <Button color="inherit" size="small" onClick={() => fetchProducts(filters, page)}>
                  Retry
                </Button>
              }
            >
              {error}
            </Alert>
          ) : loading ? (
            <Grid container spacing={2}>
              {Array.from({ length: 6 }).map((_, idx) => (
                <Grid
                  key={idx}
                  size={{ xs: 12, sm: 6, md: 6, lg: 6, xl: 6 }}
                >
                  <Box
                    sx={{
                      p: 2,
                      border: "1px solid #eee",
                      borderRadius: 2,
                      display: "flex",
                      gap: 2,
                      alignItems: "center",
                    }}
                  >
                    <Skeleton variant="rounded" width={100} height={100} />
                    <Box sx={{ flexGrow: 1 }}>
                      <Skeleton variant="text" width="80%" height={28} />
                      <Skeleton variant="text" width="50%" height={20} />
                      <Skeleton variant="text" width="30%" height={24} sx={{ mt: 1 }} />
                    </Box>
                  </Box>
                </Grid>
              ))}
            </Grid>
          ) : products && products.length === 0 ? (
            <Box
              sx={{
                textAlign: "center",
                py: 10,
                px: 2,
                borderRadius: 3,
                bgcolor: "background.paper",
                border: "1px dashed",
                borderColor: "divider",
              }}
            >
              <SearchOffIcon sx={{ fontSize: 64, color: "text.disabled", mb: 2 }} />
              <Typography variant="h6" fontWeight={600} gutterBottom>
                No products found
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                We couldn't find any products matching your selected filters or search keyword.
              </Typography>
              <Button
                variant="contained"
                onClick={resetFilters}
                sx={{ textTransform: "none", px: 3, borderRadius: 2 }}
              >
                Clear All Filters
              </Button>
            </Box>
          ) : (
            <>
              <Products products={products} />

              {/* Pagination */}
              {totalPages > 1 && (
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    mt: 5,
                    mb: 3,
                  }}
                >
                  <Pagination
                    count={totalPages}
                    page={page}
                    onChange={handlePageChange}
                    color="primary"
                    shape="rounded"
                    size={isMobile ? "small" : "medium"}
                    showFirstButton
                    showLastButton
                  />
                </Box>
              )}
            </>
          )}
        </Box>
      </Box>
    </Container>
  );
};

export default ProductsRoute;
